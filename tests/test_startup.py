"""Guard the HTML parser boundary: malformed audio markup previously swallowed JS."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.audio = {}
        self.scripts = []
        self.current = None
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "audio":
            self.audio[attrs.get("id")] = attrs
        if tag == "script":
            self.current = [attrs, ""]
    def handle_data(self, data):
        if self.current is not None:
            self.current[1] += data
    def handle_endtag(self, tag):
        if tag == "script" and self.current is not None:
            self.scripts.append(self.current)
            self.current = None

class StartupTests(unittest.TestCase):
    def test_audio_does_not_consume_settings_script(self):
        page = PageParser()
        page.feed((ROOT / "index.html").read_text(encoding="utf-8"))
        for name in ("forest", "sanctum", "levelup", "turnin", "rare"):
            self.assertEqual(page.audio["audio-" + name]["preload"], "none")
        settings = [src for attrs, src in page.scripts if "function areHintsEnabled()" in src and attrs.get("type") != "py"]
        self.assertEqual(len(settings), 1)
        self.assertTrue(any(attrs.get("src") == "./voices.js" for attrs, _ in page.scripts))
        self.assertEqual(sum(attrs.get("type") == "py" for attrs, _ in page.scripts), 1)
        with tempfile.TemporaryDirectory() as directory:
            script = Path(directory) / "settings.js"
            script.write_text(settings[0], encoding="utf-8")
            subprocess.run(["node", "--check", str(script)], check=True, capture_output=True, text=True)

if __name__ == "__main__":
    unittest.main()
