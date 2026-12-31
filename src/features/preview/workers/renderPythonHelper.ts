export const RENDER_HELPER_PYTHON = `
import json
import os
import pathlib
import tempfile
import traceback

def _load_yaml(yaml_content: str):
    try:
        from ruamel.yaml import YAML
        parser = YAML(typ="safe")
        return parser.load(yaml_content)
    except ImportError:
        import yaml
        return yaml.safe_load(yaml_content)

def _extract_file_content(result, tmp_path: pathlib.Path, pattern: str):
    if isinstance(result, str):
        possible_path = pathlib.Path(result)
        if possible_path.exists() and possible_path.is_file():
            return possible_path.read_text(encoding="utf-8")
        return result
    if isinstance(result, pathlib.Path) and result.exists() and result.is_file():
        return result.read_text(encoding="utf-8")
    files = sorted(tmp_path.rglob(pattern))
    if files:
        return files[0].read_text(encoding="utf-8")
    return None

def render_yaml_to_outputs(yaml_content: str, photo_filename=None, photo_bytes=None) -> str:
    try:
        data = _load_yaml(yaml_content)
        if not isinstance(data, dict):
            raise ValueError("YAML content must be a mapping with a top-level 'cv' key.")

        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = pathlib.Path(tmp_dir)
            if photo_filename and photo_bytes is not None:
                safe_name = pathlib.Path(str(photo_filename)).name
                target = tmp_path / safe_name
                raw = photo_bytes.to_bytes() if hasattr(photo_bytes, "to_bytes") else bytes(photo_bytes)
                target.write_bytes(raw)

            prev_cwd = os.getcwd()
            os.chdir(tmp_path)
            try:
                typ_out = tmp_path / "cv.typ"
                md_out = tmp_path / "cv.md"
                html_out = tmp_path / "cv.html"

                # RenderCV v2.x API
                try:
                    from rendercv.schema.models.rendercv_model import RenderCVModel
                    from rendercv.renderer.typst import generate_typst

                    data.setdefault("settings", {})
                    if isinstance(data["settings"], dict):
                        render_cmd = data["settings"].setdefault("render_command", {})
                        if isinstance(render_cmd, dict):
                            render_cmd["typst_path"] = str(typ_out)
                            render_cmd["markdown_path"] = str(md_out)
                            render_cmd["html_path"] = str(html_out)
                            render_cmd["dont_generate_pdf"] = True
                            render_cmd["dont_generate_png"] = True
                            render_cmd["dont_generate_html"] = False
                            render_cmd["dont_generate_markdown"] = False

                    model = RenderCVModel.model_validate(data)
                    typst_result = generate_typst(model)
                    typst_source = _extract_file_content(typst_result, tmp_path, "*.typ")
                    if typst_source is None:
                        raise RuntimeError("RenderCV did not produce a Typst (.typ) output file.")

                    markdown_source = None
                    html_source = None
                    warnings = []
                    try:
                        from rendercv.renderer.markdown import generate_markdown

                        md_result = generate_markdown(model)
                        markdown_source = _extract_file_content(md_result, tmp_path, "*.md")
                        md_path = pathlib.Path(md_result) if isinstance(md_result, (str, pathlib.Path)) else md_out
                        if md_path.exists() and md_path.is_file():
                            try:
                                from rendercv.renderer.html import generate_html

                                html_result = generate_html(model, md_path)
                                html_source = _extract_file_content(html_result, tmp_path, "*.html")
                            except Exception as html_exc:
                                html_source = None
                                warnings.append(f"HTML export generation failed: {html_exc}")
                    except Exception as md_exc:
                        markdown_source = None
                        html_source = None
                        warnings.append(f"Markdown export generation failed: {md_exc}")

                    return json.dumps({
                        "typst": typst_source,
                        "markdown": markdown_source,
                        "html": html_source,
                        "warnings": warnings,
                    })
                except ImportError:
                    pass

                # Fallback for earlier RenderCV v2.x / v1.x API
                from rendercv.data.models import RenderCVDataModel
                from rendercv.renderer.renderer import create_a_typst_file

                model = RenderCVDataModel.model_validate(data)
                result = create_a_typst_file(model, tmp_path)
                typst_source = _extract_file_content(result, tmp_path, "*.typ")
                if typst_source is None:
                    raise RuntimeError("RenderCV did not produce a Typst (.typ) output file.")
                return json.dumps({
                    "typst": typst_source,
                    "markdown": None,
                    "html": None,
                    "warnings": [],
                })
            finally:
                os.chdir(prev_cwd)
    except Exception as exc:
        tb = traceback.format_exc()
        raise RuntimeError(f"RenderCV Typst generation failed: {exc}\\n{tb}") from exc
`;
