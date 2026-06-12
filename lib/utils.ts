export const catColors: any = {
  idea: "#D4B896",
  task: "#8CB5A8", 
  person: "#A898C4",
  business: "#C49A8C",
  feeling: "#D4A0B8",
  note: "#9A9A9A"
};

export const catLabels: any = {
  idea: "Idea", task: "Task", person: "Person", 
  business: "Business", feeling: "Feeling", note: "Note"
};

export const categories = ["all", "idea", "task", "person", "business", "feeling", "note"];

export function detectMood(text: string): string {
  const lower = text.toLowerCase();
  const moods: any = {
    happy: ["happy", "great", "amazing", "excited", "joy", "love", "wonderful", "fantastic"],
    anxious: ["anxious", "nervous", "worried", "stress", "panic", "overwhelmed"],
    sad: ["sad", "down", "depressed", "unhappy", "miserable", "crying"],
    angry: ["angry", "frustrated", "annoyed", "furious", "irritated"],
    calm: ["calm", "peaceful", "relaxed", "serene", "tranquil"],
    hopeful: ["hopeful", "optimistic", "looking forward", "hope"],
    tired: ["tired", "exhausted", "drained", "fatigue", "sleepy"],
  };
  for (const [mood, words] of Object.entries(moods)) {
    if ((words as string[]).some(w => lower.includes(w))) return mood;
  }
  return "neutral";
}