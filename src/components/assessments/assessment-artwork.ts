import codingLogicChallengeImg from "@/assets/assessments/coding-logic-challenge.jpg";
import logicalDiQuizImg from "@/assets/assessments/logical-di-quiz.jpg";
import probabilityRevisionQuizImg from "@/assets/assessments/probability-revision-quiz.jpg";
import quantitativeNumbersQuizImg from "@/assets/assessments/quantitative-numbers-quiz.jpg";
import speedWorkQuizImg from "@/assets/assessments/speed-work-quiz.jpg";
import type { AssessmentIllustrationKey } from "@/lib/assessments";

export interface AssessmentArtworkAsset {
  src: string;
  backdropHex: string;
  caption: string;
}

/**
 * Static Vite-bundled 3D studio illustrations harmonized with S04 v4 tokens
 * (Sky, Royal Indigo, Honey Gold, Soft Coral, Emerald-Teal).
 */
export const ASSESSMENT_ARTWORK: Record<
  AssessmentIllustrationKey,
  AssessmentArtworkAsset
> = {
  logical_di: {
    src: logicalDiQuizImg,
    backdropHex: "#84C4F1",
    caption: "Data interpretation charts and logical reasoning grid",
  },
  coding_logic: {
    src: codingLogicChallengeImg,
    backdropHex: "#7F75ED",
    caption: "Programming logic laptop and flowchart workspace",
  },
  quantitative_numbers: {
    src: quantitativeNumbersQuizImg,
    backdropHex: "#F5CE6E",
    caption: "Quantitative aptitude exam clipboard and calculator",
  },
  speed_work: {
    src: speedWorkQuizImg,
    backdropHex: "#F1A092",
    caption: "Timed quiz checklist tablet and stopwatch",
  },
  probability_revision: {
    src: probabilityRevisionQuizImg,
    backdropHex: "#74CCB6",
    caption: "Revision progress display, probability blocks, and flashcards",
  },
};
