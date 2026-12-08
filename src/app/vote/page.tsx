import type { Metadata } from "next";
import { BallotRows } from "@/components/BallotRows";
import { RoundHistory } from "@/components/RoundHistory";

export const metadata: Metadata = { title: "Vote", description: "Mark your ballot: points from your confirmed swaps decide which charity receives the pot." };

export default function VotePage() {
  return (
    <>
      <section className="section" style={{ paddingTop: "clamp(36px,6vw,72px)" }}>
        <div className="wrap" style={{ maxWidth: 980 }}>
          <h1 className="display h1">Mark one box.</h1>
          <p className="lede" style={{ marginTop: 18, marginBottom: 36 }}>
            Your points are your weight. Pick the charity you want the pot to go to and sign the ballot with the wallet you
            swapped from. One ballot per wallet per round.
          </p>
          <BallotRows interactive />
        </div>
      </section>
      <section className="section section--rose perf-top">
        <div className="wrap" style={{ maxWidth: 980 }}>
          <h2 className="display h2" style={{ marginBottom: 28 }}>Past rounds.</h2>
          <RoundHistory />
        </div>
      </section>
    </>
  );
}
