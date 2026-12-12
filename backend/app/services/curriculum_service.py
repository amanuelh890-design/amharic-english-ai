from app.models.curriculum import ExerciseItem, Lesson, LevelSummary, VocabularyItem
from app.models.teaching import CEFRLevel


LEVEL_METADATA: dict[CEFRLevel, dict[str, str]] = {
    CEFRLevel.PRE_A1: {
        "title": "Level 1: Absolute Beginner (Pre-A1 / A0)",
        "title_am": "ደረጃ 1፡ ፍጹም ጀማሪ",
        "description": "English sounds, greetings, introductions, numbers, colors, and everyday words with full Amharic support.",
    },
    CEFRLevel.A1: {
        "title": "Level 2: Beginner (A1)",
        "title_am": "ደረጃ 2፡ ጀማሪ",
        "description": "Subject pronouns, am/is/are, simple present tense, daily routines, and basic questions.",
    },
    CEFRLevel.A2: {
        "title": "Level 3: Elementary (A2)",
        "title_am": "ደረጃ 3፡ መሠረታዊ",
        "description": "Past and future tenses, shopping, directions, and everyday conversations.",
    },
    CEFRLevel.B1: {
        "title": "Level 4: Intermediate (B1)",
        "title_am": "ደረጃ 4፡ መካከለኛ",
        "description": "Extended conversations, storytelling, expressing opinions, and workplace communication.",
    },
    CEFRLevel.B2: {
        "title": "Level 5: Upper Intermediate (B2)",
        "title_am": "ደረጃ 5፡ ከፍተኛ መካከለኛ",
        "description": "Debates, professional communication, presentations, and complex discussions.",
    },
    CEFRLevel.C1_C2: {
        "title": "Level 6: Advanced (C1-C2)",
        "title_am": "ደረጃ 6፡ የላቀ",
        "description": "Academic and executive English, nuanced idioms, and fluent critical discussions.",
    },
}


STARTER_LESSONS: list[Lesson] = [
    Lesson(
        id="pre_a1_01_greetings",
        cefr_level=CEFRLevel.PRE_A1,
        order=1,
        title="Basic Greetings",
        title_am="መሠረታዊ ሰላምታዎች",
        summary="Learn how to say hello, good morning, good afternoon, and goodbye politely.",
        objectives=[
            "Greet people at different times of the day",
            "Respond politely to 'How are you?'",
            "Say goodbye naturally",
        ],
        vocabulary=[
            VocabularyItem(
                english="Hello",
                amharic="ሰላም",
                pronunciation_guide="heh-LOH",
                example_en="Hello! Welcome to class.",
                example_am="ሰላም! ወደ ትምህርት እንኳን በደህና መጡ።",
            ),
            VocabularyItem(
                english="Good morning",
                amharic="እንደምን አደርክ / አደርሽ",
                pronunciation_guide="gud MOR-ning",
                example_en="Good morning, teacher.",
                example_am="እንደምን አደሩ መምህር።",
            ),
            VocabularyItem(
                english="Thank you",
                amharic="አመሰግናለሁ",
                pronunciation_guide="THANK yoo",
                example_en="Thank you very much.",
                example_am="በጣም አመሰግናለሁ።",
            ),
        ],
        exercises=[
            ExerciseItem(
                id="ex_greet_1",
                exercise_type="repeat_aloud",
                prompt_en="Say 'Good morning' slowly and clearly.",
                prompt_am="'Good morning' የሚለውን ቃል ቀስ ብለህ በግልጽ ተናገር።",
                expected_answer="Good morning",
            ),
            ExerciseItem(
                id="ex_greet_2",
                exercise_type="translate",
                prompt_en="How do you say 'አመሰግናለሁ' in English?",
                prompt_am="'አመሰግናለሁ' በእንግሊዝኛ እንዴት ይባላል?",
                expected_answer="Thank you",
            ),
        ],
    ),
    Lesson(
        id="pre_a1_02_introductions",
        cefr_level=CEFRLevel.PRE_A1,
        order=2,
        title="Introducing Yourself",
        title_am="ራስን ማስተዋወቅ",
        summary="Learn how to say your name, where you are from, and ask someone's name.",
        objectives=[
            "Say 'My name is ...' and 'I am ...'",
            "Say 'I am from Ethiopia'",
            "Ask 'What is your name?'",
        ],
        vocabulary=[
            VocabularyItem(
                english="My name is...",
                amharic="ስሜ ... ይባላል",
                pronunciation_guide="mai NAYM iz",
                example_en="My name is Amanuel.",
                example_am="ስሜ አማኑኤል ይባላል።",
            ),
            VocabularyItem(
                english="Nice to meet you",
                amharic="ስላገኘሁህ/ሽ ደስ ብሎኛል",
                pronunciation_guide="nais too MEET yoo",
                example_en="Hello Sara, nice to meet you.",
                example_am="ሰላም ሳራ፣ ስላገኘሁሽ ደስ ብሎኛል።",
            ),
        ],
        exercises=[
            ExerciseItem(
                id="ex_intro_1",
                exercise_type="speak_prompt",
                prompt_en="Introduce yourself using 'My name is...' and 'I am from Ethiopia.'",
                prompt_am="'My name is...' እና 'I am from Ethiopia.' በመጠቀም ራስህን አስተዋውቅ።",
                expected_answer="My name is [Name]. I am from Ethiopia.",
            ),
        ],
    ),
    Lesson(
        id="a1_01_am_is_are",
        cefr_level=CEFRLevel.A1,
        order=1,
        title="Using Am, Is, and Are",
        title_am="Am, Is እና Are አጠቃቀም",
        summary="Master the verb 'to be' in simple positive sentences.",
        objectives=[
            "Use 'I am', 'He/She/It is', and 'You/We/They are'",
            "Describe yourself and others in simple sentences",
        ],
        vocabulary=[
            VocabularyItem(
                english="I am",
                amharic="እኔ ... ነኝ",
                pronunciation_guide="ai am",
                example_en="I am a student.",
                example_am="እኔ ተማሪ ነኝ።",
            ),
            VocabularyItem(
                english="She is",
                amharic="እሷ ... ናት",
                pronunciation_guide="shee iz",
                example_en="She is a doctor.",
                example_am="እሷ ዶክተር ናት።",
            ),
        ],
        exercises=[
            ExerciseItem(
                id="ex_be_1",
                exercise_type="fill_blank",
                prompt_en="Fill in the blank: 'They ___ my friends.' (am / is / are)",
                prompt_am="ባዶውን ቦታ ሙላ: 'They ___ my friends.' (am / is / are)",
                expected_answer="are",
            ),
        ],
    ),
]


class CurriculumService:
    """Provides structured CEFR levels, lessons, vocabulary, and exercises."""

    def list_levels(self) -> list[LevelSummary]:
        summaries: list[LevelSummary] = []
        for level, meta in LEVEL_METADATA.items():
            count = sum(1 for lesson in STARTER_LESSONS if lesson.cefr_level == level)
            summaries.append(
                LevelSummary(
                    cefr_level=level,
                    title=meta["title"],
                    title_am=meta["title_am"],
                    description=meta["description"],
                    lesson_count=count,
                )
            )
        return summaries

    def list_lessons_by_level(self, cefr_level: CEFRLevel) -> list[Lesson]:
        lessons = [lesson for lesson in STARTER_LESSONS if lesson.cefr_level == cefr_level]
        return sorted(lessons, key=lambda item: item.order)

    def get_lesson_by_id(self, lesson_id: str) -> Lesson | None:
        for lesson in STARTER_LESSONS:
            if lesson.id == lesson_id:
                return lesson
        return None
