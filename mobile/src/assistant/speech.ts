export async function speakReply(text: string): Promise<void> {
  const spoken = text.replace(/\s+/g, " ").trim();
  if (!spoken) {
    return;
  }
  try {
    const Speech = await import("expo-speech");
    await Speech.stop();
    Speech.speak(spoken, { language: "hi-IN", rate: 0.95 });
  } catch {
    // The words still show in the chat if this Expo Go build cannot speak.
  }
}

export async function stopSpeaking(): Promise<void> {
  try {
    const Speech = await import("expo-speech");
    Speech.stop();
  } catch {
    // Nothing is playing.
  }
}
