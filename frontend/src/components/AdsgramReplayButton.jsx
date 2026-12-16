import { useState } from "react";
import { showRewardedAd } from "../adsgram";

export default function AdsgramReplayButton({ onReward, label }) {
  const [showing, setShowing] = useState(false);
  const [message, setMessage] = useState("");

  async function handleClick() {
    if (showing) return;
    setShowing(true);
    setMessage("");
    try {
      const rewarded = await showRewardedAd();
      if (rewarded) {
        await onReward();
      } else {
        setMessage("Watch the full ad to unlock another match.");
      }
    } catch (error) {
      const detail = error?.description || error?.message;
      setMessage(detail ? `Ad couldn't be shown: ${detail}` : "Ad couldn't be shown. Please try again.");
    } finally {
      setShowing(false);
    }
  }

  return (
    <>
      <button className="btn primary full" onClick={handleClick} disabled={showing}>
        {showing ? "Loading ad…" : label}
      </button>
      {message && <p className="msg" role="status">{message}</p>}
    </>
  );
}
