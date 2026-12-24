"""Answers in the published files that we think were recorded wrongly.

quality.py shows the evidence for each line and what it does to the figures, and faults.md says how
to see it for yourself. The site leaves out whatever the catalogue lists under leaveOut. This list is
ours: it says what should be there.

Hospitals are given by the start of their code, never by name. The first three characters stand for
the organisation that runs the hospital. All of this is about how answers were recorded. It says
nothing about care.
"""

FAULTS = [
    {"name": "the knee giving way", "where": "one private hospital group (NVC) and one NHS trust (RCB)", "desks": ["NVC", "RCB"],
     "questions": ["knee-giveway"],
     "what": "Best and worst are swapped after the operation: at the group on some forms of 2022/23 and on nearly all since, "
             "at the trust on most forms."},
    {"name": "five answers about the hip", "where": "one private hospital group (NVC)", "desks": ["NVC"],
     "questions": ["hip-sudden", "hip-night", "hip-stand", "hip-limp", "hip-work"],
     "what": "Best and worst are swapped on many forms of 2022/23, mostly before the operation. The later years look sound."},
    {"name": "feeling much better", "where": "two private hospital groups (NT3, NT4)", "desks": ["NT3", "NT4"],
     "questions": ["knee-better", "hip-better"],
     "what": "On most forms of 2022/23 and 2023/24 the column does not hold this answer. It holds a number for a complication. "
             "2024/25 looks sound."},
    {"name": "four things that can go wrong", "where": "two private hospital groups (NT3, NT4)", "desks": ["NT3", "NT4"],
     "questions": [f"{joint}-{worry}" for joint in ("knee", "hip") for worry in ("wound", "urine", "bleeding", "allergy")],
     "what": "On the same forms a no was left blank, so nearly everyone who counts as having answered said yes. 2024/25 looks "
             "sound."},
    {"name": "a reaction to a drug", "where": "one NHS trust (RGR)", "desks": ["RGR"], "questions": ["knee-allergy", "hip-allergy"],
     "what": "Half the people are down as having had one, about five times as many as elsewhere."},
    {"name": "feeling much better", "where": "one NHS trust (RRJ)", "desks": ["RRJ"], "questions": ["knee-better", "hip-better"],
     "what": "Many people with a nearly perfect score are down as only a little better, which hardly happens elsewhere. In "
             "2024/25 there are fewer."},
]

# Every answer at this hospital follows a pattern seen nowhere else, so its figures are not compared with others.
DIFFERENT_PATTERN = {"RRJ": "Many forms give the same answer to all twelve questions, and the same sets of answers "
                            "come back again and again. We do not know why."}


def recommended_leave_out(question_id):
    """The starts of desk codes to leave out for a question."""
    return sorted({desk for fault in FAULTS if question_id in fault["questions"] for desk in fault["desks"]})


def doubtful(desks, question_id):
    """Which of these desks' answers to this question should not be used."""
    starts = tuple(recommended_leave_out(question_id))
    return desks.str.startswith(starts).to_numpy() if starts else (desks != desks).to_numpy()
