# Bid review (bid-studio)

## Purpose

Tenders for public works are increasingly scored by a large language model: the technical document (the construction
organisation design) receives a subjective score, and only the highest scores enter the price round. Bid review predicts
that score before submission, explains it, and improves the document.

The base model of the scoring system may be known; its tuning and prompts are not. The service therefore builds a
_shadow panel_ from configurable models and calibrates it with a few past bids whose real scores are known.

## Rules

1. The models are configuration. A model service is any OpenAI-compatible address, public or inside a private network;
   a seat (driver, judge, holdout) names a service and a model. The default uses one service, so that a single key
   gives every function; the driver and the judge are different models, so that no model judges its own text.
2. Samples are past bids with their tender document, real score, full score (5 or 100) and the shortlist line of their
   project. Projects are scored on different scales, so the target is the margin to that line in points of 100.
3. A judge accumulates points found (how many distinct, concrete measures, which sub-items are covered, how well they
   fit the project) and lists errors separately. It does not subtract for errors (see Evidence).
4. Calibration selects one measure from a fixed short list (amount of content, coverage, depth, points found) and fits
   one line with shrinkage. Its error is nested leave-one-out: the sample held out takes no part in choosing the
   measure or in the fit. The error and the baseline (guessing the mean) are both shown. When the error is not clearly
   below the baseline, no margin is predicted. Predictions do not extrapolate beyond the samples.
5. The criteria inferred from the samples explain the result and guide the rewrite. They are not given to the judges.
6. Improvement is a loop: the panel names gaps and errors, the driver strengthens the sections concerned within the
   page limit, deterministic guards check the text, and the judges compare the old and new version of each section
   blind, in both orders. A section is kept only when it wins by at least half of the votes and the pages still fit;
   the judges are told that length alone is no merit. A holdout judge outside the loop compares the first and last
   version the same way.
7. Improvement works by substance. The service never
   - adds a number or a standard that is in neither the original nor the tender document (missing facts are listed for
     the bidder);
   - copies text from a sample (samples inform criteria only; overlap is checked);
   - writes instructions to the scoring model or hidden characters, and it reports them when a document contains any;
   - gains room by shrinking the body text: pages are estimated at the layout the tender document recommends, with the
     column widths of the Word export; three pages are kept free for drawings, which the text does not carry.
8. After the last round every changed section is checked against the original. The program lists the original sentences
   whose words no longer occur; the driver model says which of them carry substance, and names requirements that differ.
   Only quotations found in both texts count. Losses and unfounded changes are repaired by local edits, not by a new
   rewrite; the judges then compare the section again. The original may itself be wrong: an edit is refused when it
   contradicts the tender document, and a refusal counts only with a quotation that the program finds there. A
   corrected value is not brought back. What still differs is listed for the bidder.
   Remarks about a change are removed from the text, which is to be submitted.
9. Every change is listed with the text before and after and its reasons. The bidder decides.
10. Documents, samples and results stay in the data directory of this computer. Text is sent only to the configured
    model services. Keys are stored in the credential store and are never read back.

## Evidence

The design follows a trial on eleven past bids with published scores (anonymous summary; the bids are not in this
repository). Error is the mean absolute error of the predicted margin; guessing the mean gives 2.9 points.

| Approach                                               | Rank correlation | Error     |
| ------------------------------------------------------ | ---------------- | --------- |
| Strict judge that subtracts for errors (two models)    | 0.00 / -0.25     | no better |
| Accumulating judge, points found (best single model)   | 0.77             | 1.8       |
| Accumulating judge, coverage (same model)              | 0.40             | 2.7       |
| Amount of content (logarithm of the characters)        | 0.89             | 1.6 - 1.7 |
| Shipped calibration, nested leave-one-out, eleven bids | 0.89             | 1.7 - 2.2 |

- A strict judge finds real errors reliably, but errors did not separate high from low scores. They are therefore
  reported and corrected, not used to predict.
- Judges differ in repeatability: two runs of one model agreed at 0.77, of two others at 0.17 and -0.03. Choose judges
  by repeatability.
- The shipped calibration was run twice with separate judge runs: error 1.7 and 2.2, and the held-out prediction on the
  right side of the shortlist line for 9 and 8 of 11 bids. On subsets of ten samples the error varied from 1.6 to 2.4.
  The spread comes from the choice of the measure inside the nested procedure.
- The score of a whole document cannot decide on a rewrite: in a first version a round of eleven rewritten sections was
  refused because the index moved from 81.9 to 80.1, which is within the variation between two runs. Blind comparison
  of one section was checked with three models on six sections: identical text was called even, and versions padded
  with empty phrases or shortened by two fifths lost, in all 108 votes.
- Trial on a low-scoring bid that took no part in calibration (predicted margin -4.8, published -7.1): ten of eleven
  rewritten sections were kept, each by all four votes, and the holdout judge preferred all ten. The predicted margin
  rose to -2.9 at the page limit. The prediction rests on the amount of content, which the rewrite increases, so this
  rise is no independent proof. Every number added occurs in the bid or the tender document; the longest passage
  shared with a sample was 14 characters.
- With the default seats (one model service, one key) calibration on ten samples had an error of 1.8 against 3.0 for
  the mean. On the held-out bid ten sections were kept; two models of another vendor, which take no part in the
  product configuration, preferred the new version of every section in all 40 votes.
- A bid that already fills the page limit is improved within its present length: the rewrite condenses first and a
  section is accepted when the document does not take more lines than before. In a first version the limit was
  absolute, and every change to such a bid was refused.
- Placebo: nine sections were rephrased without new content. Three judges gave 19 votes for, 15 against and 20 ties,
  so the comparison does not favour text only because a model wrote it.
- A blind comparison does not notice lost data. In 5.1.0 a rewrite dropped a row of a schedule and moved a start date,
  and every judge still preferred it. Numbers, dates and periods of the original are therefore compared by the
  program; a rewrite with differences is sent back, a sentence or row is not removed when original data would go with
  it, and what still differs is listed for the user.
- A model of a third vendor, outside the product, was then used as an adversarial reviewer. It preferred the optimized
  versions in 97 of 101 votes on five bids, yet its objections led to losses that numbers do not show: a paragraph on
  confined-space work was gone, a number of instruments and an insertion depth had changed. It also reported a
  qualification that the rewrite had rightly corrected to the tender document, so differences are not simply undone.
  With the closing check, sentences that this reviewer quotes as lost, and whose words the program cannot find in the
  new version, fell from 68 to 23 on three bids (48 to 11, 4 to 3, 16 to 9); most of the rest are slogans. The new
  versions won 60 of 62 votes. Asking a model to search for losses misses many; a list made by the program, which the
  model only judges, finds more.
- Two trials of the closing check failed first. Without the tender document it undid a correct change of a
  qualification. When the reasons given for a rewrite were enough to refuse a repair, a safety measure removed as "not
  part of this project" stayed out, although the tender document does not say so. Hence the quotation in rule 8.
- A judge that reads the whole document misses single contradictions: a qualification below the tender document stayed
  in one of three runs. The bid is therefore compared with the extracted requirements on its own, before the first
  round and after every judging, and both quotations must be found. The staff requirements are extracted as a list of
  their own; mixed with the others they were missing in one of three extractions. With both changes the qualification
  was found in three of three runs.
- In a trial of this comparison the area of one item was replaced with that of another, and the reviewer outside the
  product noticed the contradiction. Quantities are therefore compared only when both texts name the same thing, and
  they are reported, not changed: the quantities of a bid mostly come from the bill of quantities, which is more exact
  than the summary in the tender notice.
- The rounds leave one and a half pages free for the closing check. In a trial without this reserve a full document
  had no room to put lost measures back.
- The same model as the judge of the panel: on ten samples the error was 3.0 against 2.8 for the mean, so no margin was
  shown; on eleven it was 1.7. A judge has to be checked by calibration before its predictions are used.
- Limits: few samples, all low scores from one bidder, and several measures tried. Amount of content may stand for
  thoroughness and need not be a cause. One bid collected as a high-scoring example, without a published score, does
  not fit the line. Two nearly identical bids scored 1.7 points apart, which bounds what any model can reach.

## State

The Host owns all state. One job (calibration, review, improvement) runs at a time and continues when the page is
closed; the page polls the overview. A job that ends because the application quits is not resumed; reviews of samples
already completed are kept.

## Surfaces

The sidebar has one destination, _Professional services_, for this and later services. It opens a catalogue; a service is one entry
of the catalogue (`packages/ui/src/service-hub`). Not offered in remote workspaces, on the web or on the phone.
