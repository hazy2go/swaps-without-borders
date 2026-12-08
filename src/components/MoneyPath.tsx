const STEPS = [
  {
    t: "You swap",
    p: "Any token on any network SODAX routes, stocks included. The quote is the same one you would get anywhere on SODAX.",
  },
  {
    t: "0.1% is set aside",
    p: "The partner fee is written into your intent on our server, so it cannot be skipped or redirected. You see the exact amount before you sign.",
  },
  {
    t: "It lands in the box",
    p: "SODAX credits the fee on the Sonic hub to one public wallet that is used for nothing else. Anyone can read its balance.",
    live: true,
  },
  {
    t: "You get a vote",
    p: "Once solvers fill your swap, its USD value becomes points. Points weigh your ballot when a round opens.",
  },
  {
    t: "The winner is paid",
    p: "Three charities per round. The one with the most points behind it receives the pot, and the count starts again.",
  },
];

export function MoneyPath() {
  return (
    <ol className="path">
      {STEPS.map((s, i) => (
        <li key={s.t} data-live={s.live ? "true" : undefined}>
          <span className="path__n">{String(i + 1).padStart(2, "0")}/05</span>
          <div className="path__t">{s.t}</div>
          <p>{s.p}</p>
        </li>
      ))}
    </ol>
  );
}
