from app.adapters.speech import clean_transcript


def test_clean_transcript_keeps_hinglish_words() -> None:
    assert clean_transcript('  "10 kg cheeni restock karo"  ') == "10 kg cheeni restock karo"


def test_clean_transcript_drops_silence() -> None:
    assert clean_transcript("(silence)") == ""
    assert clean_transcript("   ") == ""
