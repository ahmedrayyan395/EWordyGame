const ADSGRAM_BLOCK_ID = "65798";

export async function showRewardedAd() {
  if (typeof window.Adsgram?.init !== "function") {
    throw new Error("AdsGram is unavailable. Please try again later.");
  }

  const result = await window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID }).show();
  return result.done;
}
