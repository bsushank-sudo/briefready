from flask import Flask, jsonify, render_template, request
from llm import analyse
from verify import verify
from questions import questions, brief

app = Flask(__name__)
if hasattr(app, "config"):
    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024


@app.get("/")
@app.get("/index.html")
def home():
    return render_template("index.html")


@app.get("/workspace.html")
def workspace():
    return render_template("workspace.html")


@app.get("/features.html")
def features():
    return render_template("features.html")


@app.get("/about.html")
def about():
    return render_template("about.html")


@app.post("/analyse")
def run():
    try:
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or not isinstance(data.get("text"), str):
            raise ValueError("Please provide a client request to analyse.")
        text = data["text"].strip()
        if not text:
            raise ValueError("Please paste a client request first.")
        items = verify(analyse(text), text)
        return jsonify(items=items, brief=brief(items), questions=questions(items))
    except ValueError as e:
        return jsonify(error=str(e)), 400
    except Exception as e:
        app.logger.error("Analysis failed: %s", type(e).__name__)
        return jsonify(error="Could not analyse. Try again."), 500


if __name__ == "__main__":
    app.run()
