import atexit
import re
from functools import lru_cache
from threading import Lock

import language_tool_python
import spacy
from language_tool_python.utils import correct
from lemminflect import getInflection

lock = Lock()
past_marker = re.compile(
    r"\byesterday\b|\blast\s+(night|week|month|year)\b",
    re.IGNORECASE,
)


@lru_cache(maxsize=1)
def get_tool():
    tool = language_tool_python.LanguageTool("en-US")
    atexit.register(tool.close)
    return tool


@lru_cache(maxsize=1)
def get_nlp():
    return spacy.load("en_core_web_sm", disable=["ner"])


def tense_suggestions(text):
    issues = []
    for sentence in get_nlp()(text).sents:
        root = sentence.root

        # Only suggest simple past for uncomplicated declarative clauses.
        if root.pos_ != "VERB" or root.tag_ not in ("VBP", "VBZ"):
            continue
        if any(t.is_quote or t.text == "?" for t in sentence):
            continue
        if not any(c.dep_ == "nsubj" for c in root.children):
            continue
        if any(t != root and t.pos_ in ("VERB", "AUX") for t in sentence):
            continue

        for marker in past_marker.finditer(sentence.text):
            start = sentence.start_char + marker.start()
            end = sentence.start_char + marker.end()
            if not any(
                start <= t.idx < end
                and t.head == root
                and t.dep_ in ("advmod", "npadvmod", "obl")
                for t in sentence
            ):
                continue
            forms = getInflection(root.lemma_, tag="VBD")
            if not forms or forms[0].lower() == root.text.lower():
                continue
            replacement = forms[0]
            if root.text[0].isupper():
                replacement = replacement.capitalize()
            issues.append({
                "source": "Contextual tense rule",
                "stage": "language_tool_draft",
                "text": root.text,
                "offset": root.idx,
                "length": len(root.text),
                "message": (
                    f"'{marker.group()}' indicates past time. "
                    "Consider simple past if describing a completed event."
                ),
                "suggestions": [replacement],
            })
            break

    return issues


def analyze_grammar(text):
    with lock:
        matches = get_tool().check(text)
        issues = [
            {
                "source": "LanguageTool",
                "stage": "original",
                "text": m.matched_text,
                "offset": m.offset,
                "length": m.error_length,
                "message": m.message,
                "suggestions": list(m.replacements[:5]),
            }
            for m in matches
        ]
        draft = correct(text, matches)
        tense_issues = tense_suggestions(draft)
        suggested = draft
        for issue in sorted(tense_issues, key=lambda x: x["offset"], reverse=True):
            i = issue["offset"]
            j = i + issue["length"]
            suggested = suggested[:i] + issue["suggestions"][0] + suggested[j:]
        return {
            "original": text,
            "language_tool_draft": draft,
            "corrected": suggested,
            "issues": issues + tense_issues,
        }


if __name__ == "__main__":
    for sample in (
        "i go to collegee yesterday",
        "She eats lunch last week.",
        "I go to college every day.",
    ):
        result = analyze_grammar(sample)
        print("Original:", sample)
        print("Suggested:", result["corrected"])
        for issue in result["issues"]:
            print("-", issue["source"], ":", issue["message"])
        print()
