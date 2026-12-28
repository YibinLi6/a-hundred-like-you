// The page: it lists the walks. The assistant reads the same list through site-actions.js.

const WALKS = [
  { day: "Monday", name: "Round the park", miles: 1, hills: "Flat", rests: "A bench every few minutes" },
  { day: "Wednesday", name: "Along the canal", miles: 2, hills: "Flat", rests: "Five benches and a café halfway" },
  { day: "Friday", name: "Mill Hill", miles: 3, hills: "One steep hill", rests: "Two benches at the top" },
  { day: "Sunday", name: "The long lane", miles: 5, hills: "Gentle hills", rests: "One stop at the inn" },
];

export class WalksPage {
  /** Everything the page says, as plain data. */
  static read() {
    const partner = document.querySelector("#partner");
    return {
      meeting: "The library, at 10 in the morning",
      walks: WALKS,
      partner: {
        name: partner.textContent,
        link: partner.href,
        asks: "How it went for people after a new hip or knee",
      },
    };
  }

  static show() {
    const list = document.querySelector("#walks");
    list.replaceChildren(
      ...WALKS.map(({ day, name, miles, hills, rests }) => {
        const item = document.createElement("li");
        const title = document.createElement("h3");
        title.textContent = name;
        const when = document.createElement("p");
        when.className = "when";
        when.textContent = day;
        const about = document.createElement("p");
        about.textContent = `${miles === 1 ? "1 mile" : `${miles} miles`}. ${hills}. ${rests}.`;
        item.append(when, title, about);
        return item;
      }),
    );
  }
}

if (typeof document !== "undefined") WalksPage.show();
