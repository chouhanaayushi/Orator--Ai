import re
from collections import Counter

FILLERS = {"um", "umm", "uh", "uhh", "hmm", "erm"}

def analyze_speech(text, duration=None, source="text"):
    words = re.findall(r"\b[^\W_]+(?:['’][^\W_]+)*\b", text.lower(), re.UNICODE)
    total = len(words)
    unique = len(set(words))
    fillers = {word: count for word, count in Counter(words).items() if word in FILLERS}
    wpm = round(total * 60 / duration, 2) if source == "voice" and duration and total else None
    return {
        "source": source,
        "duration_seconds": round(duration, 2) if source == "voice" and duration else None,
        "total_words": total,
        "unique_words": unique,
        "filler_words": fillers,
        "total_fillers": sum(fillers.values()),
        "words_per_minute": wpm,
        "vocabulary_diversity": round(unique / total * 100, 2) if total else None,
    }
