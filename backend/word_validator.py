import random
from string import ascii_lowercase

from english_words import get_english_words_set

from config import Config

# Starter candidates stay common; validation still uses the full dictionary.
COMMON_STARTERS = """
cat dog sun car bus hat red run big sit cup pen bed map top day sea eye man boy key ice hot fun win dad pig fox sky bag egg toy
game play word time good home book tree star moon road door hand face note love fish bird farm city town walk talk fast slow blue gold rain wind snow food hope kind nice jump open turn name ship boat park work fine mind easy head best team song cake milk room hill seed leaf bank body care dark deep feel fire gift grow hold keep land left line live long look make meet move near page part read rest ride ring rise safe sand shoe show sing size soft some soon stop take tell test text tide trip true used view warm wash weak wear west wide wife wild wish wolf wood year your zero
house water table chair apple bread world happy smile plant light night dream music story tiger beach green earth learn write drink clock phone shirt train space sweet heart laugh river quiet money floor paper fruit grass horse black white brown clean clear close dance early enjoy faith field final first fresh front funny great group guide habit heavy human image index judge known later leave level local lucky lunch magic match media mercy metal might model month moral motor mouth movie nerve never north offer order other owner paint party peace phase piece plain point power price pride prime print prize proof quick radio raise range reach ready reply right round sharp sheet shelf shift shine short sight skill sleep smart smell smoke solid sound south speak speed spend sport stand stone store storm study sugar teach thank thick thing think throw tight today tooth touch track treat trust union unity voice waste watch wheel while white whole woman worry wrong young
garden planet orange purple family friend school summer winter letter little change people simple travel bright dinner market yellow animal mother father camera flower circle answer beauty better border bottle branch bridge budget button cancer candle castle center chance charge cheese choice church client coffee column coming common copper corner couple course create credit danger decide degree demand design doctor dollar driver effect effort either energy engine enough escape except excuse expand expect expert fabric factor fellow figure finger finish flight forest forget gentle golden ground growth handle happen health honest ignore inside island itself jacket junior keeper leader length likely listen living locate lonely manner manual matter memory mental method middle minute mirror modern moment monkey motion nearly notice number object office parent period person phrase player pocket police pretty public reason record region remain remind repair report result rhythm rocket search season second secret select senior settle shadow should signal single slowly soccer spring square stable start state steady street strong sudden supply symbol system tender theory ticket timber timely toward unable unique united useful valley verbal vessel victim vision volume walker wealth weight wonder
morning picture journey country battery chicken thought present walking reading parking respect mistake weather bedroom weekend teacher brother village freedom landing outside someone another already believe between blanket capture careful ceiling channel chapter charity citizen classic collect college comfort company concert connect control courage curtain declare defense deliver despite destroy digital drawing driving dynamic economy educate element enhance example excited explain explore factory failure famous feature feeling fiction finally finance finding forward gallery general grocery habitat happily healthy history imagine improve include initial inspire instant interest knowing leading liberty manager meaning measure meeting mention message million minimum miracle missing mission mixture monitor mystery natural neither network notable nothing nuclear obvious observe officer operate opinion organize outcome package passage pattern payment perform pioneer plastic possible predict prepare preserve previous primary privacy problem process produce product program project promise protect protein provide publish purpose quickly quietly rainfall realize receipt recycle reflect regular release response routine science section sentence serious service setting shelter shopping similar simply singing sibling silence society somehow speaker special species speech station storage strange student subject succeed success suggest support suppose surface survive tractor trouble typical unknown unusual utility vehicle victory visitor waiting welcome whether willing wishing woodland worried youthful yourself
computer language building elephant birthday sunlight anything keyboard mountain football hospital favorite sunshine children practice together airplane shoulder location hometown baseball treasure sentence behavior directly
""".split()


class WordValidator:
    def __init__(self):
        self.words = {
            word
            for word in get_english_words_set(["web2"], lower=True)
            if len(word) in Config.WORD_LENGTH_OPTIONS and word.isascii() and word.isalpha()
        }
        self.words_by_length = {
            length: tuple(sorted(word for word in self.words if len(word) == length))
            for length in Config.WORD_LENGTH_OPTIONS
        }
        self.starters_by_length = {
            length: tuple(
                word
                for word in COMMON_STARTERS
                if len(word) == length and word in self.words
            )
            for length in Config.WORD_LENGTH_OPTIONS
        }

    def is_valid(self, word: str, length: int | None = None) -> bool:
        if not isinstance(word, str):
            return False
        normalized = word.strip().lower()
        expected_length = Config.WORD_LENGTH if length is None else length
        return (
            expected_length in self.words_by_length
            and len(normalized) == expected_length
            and normalized.isascii()
            and normalized.isalpha()
            and normalized in self.words
        )

    def random_word(self, length: int = Config.WORD_LENGTH) -> str:
        words = self.starters_by_length.get(length, ()) or self.words_by_length.get(length, ())
        if not words:
            raise ValueError(f"No dictionary words available with {length} letters.")
        return random.choice(words)

    def one_letter_apart(self, a: str, b: str) -> bool:
        if len(a) != len(b) or a == b:
            return False
        return sum(x != y for x, y in zip(a, b)) == 1

    def legal_moves(self, current: str, used: set) -> list[str]:
        """All valid, unused words that differ by exactly one letter."""
        if len(current) not in self.words_by_length:
            return []

        used_words = {word.lower() for word in used}
        moves = set()
        for index, original in enumerate(current.lower()):
            for letter in ascii_lowercase:
                if letter == original:
                    continue
                candidate = current[:index].lower() + letter + current[index + 1 :].lower()
                if candidate not in used_words and candidate in self.words:
                    moves.add(candidate)
        return sorted(moves)

validator = WordValidator()