import { useRef, useState } from "react";
import "./App.css";

function App() {
  const [text, setText] = useState(
    "Hello, this is my AWS Polly text-to-speech demo."
  );
  const [voiceId, setVoiceId] = useState("Joanna");
  const [engine, setEngine] = useState("neural");
  const [audioUrl, setAudioUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const audioRef = useRef(null);

  const handleReadAloud = async () => {
    setError("");
    setAudioUrl("");

    if (!text.trim()) {
      setError("Please enter some text first.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("http://localhost:8000/api/synthesize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text,
          voice_id: voiceId,
          engine: engine,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to generate speech.");
      }

      setAudioUrl(data.audio_url);

      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.play();
        }
      }, 300);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="card">
        <h1>AWS Text-to-Speech Reader</h1>

        <p className="subtitle">
          Type text and use Amazon Polly to read it aloud.
        </p>

        <label>Text to Read</label>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={8}
          placeholder="Enter text here..."
        />

        <div className="row">
          <div className="field">
            <label>Voice</label>
            <select
              value={voiceId}
              onChange={(event) => setVoiceId(event.target.value)}
            >
              <option value="Joanna">Joanna - US English</option>
              <option value="Matthew">Matthew - US English</option>
              <option value="Amy">Amy - British English</option>
              <option value="Brian">Brian - British English</option>
            </select>
          </div>

          <div className="field">
            <label>Engine</label>
            <select
              value={engine}
              onChange={(event) => setEngine(event.target.value)}
            >
              <option value="neural">Neural</option>
              <option value="standard">Standard</option>
            </select>
          </div>
        </div>

        <button onClick={handleReadAloud} disabled={loading}>
          {loading ? "Generating..." : "Read Aloud"}
        </button>

        {error && <p className="error">{error}</p>}

        {audioUrl && (
          <div className="audio-box">
            <p>Generated Audio:</p>
            <audio ref={audioRef} controls src={audioUrl}></audio>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;