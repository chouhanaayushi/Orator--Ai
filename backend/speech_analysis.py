import re
from collections import Counter


def analyze_speech(text, duration):

    words = re.findall(r"\b[\w]+(?:'[\w]+)?\b", text.lower())

    total_words = len(words)
    unique_words = len(set(words))

    fillers = ["um", "umm", "uh", "hmm", "uhh"]

    filler_counts = {
        word: words.count(word)
        for word in fillers
        if word in words
    }

    speaking_speed = round(total_words * 60 / duration, 2) if duration > 0 else 0

    vocabulary_diversity = round(unique_words / total_words * 100, 2) if total_words else 0

    return {
        "total_words": total_words,
        "unique_words": unique_words,
        "filler_words": filler_counts,
        "total_fillers": sum(filler_counts.values()),
        "words_per_minute": speaking_speed,
        "vocabulary_diversity": vocabulary_diversity
    }