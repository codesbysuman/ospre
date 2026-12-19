export interface SeedNote {
  id: string
  subject: string
  rawMd: string
}

export const SEED_NOTES: SeedNote[] = [
  {
    id: 'bio-cell-04',
    subject: 'Biology',
    rawMd: `---
id: bio-cell-04
subject: Biology
topic: Cell Structure & Energy
tags: [mitochondria, atp, exam-prep]
source: lecture-notes
doubts:
  - term: mitochondria
    answer: Double-membraned organelles that generate ATP via oxidative phosphorylation. Their inner membrane folds into cristae to maximize ATP synthase surface area.
  - term: cristae
    answer: Sheet-like folds of the inner mitochondrial membrane that concentrate electron transport chain complexes and sustain the steep proton gradient.
  - term: ATP synthase
    answer: Rotary enzyme embedded in the inner membrane. As protons flow back into the matrix down their gradient, it spins to phosphorylate ADP into ATP.
  - term: proton-motive force
    answer: The electrochemical gradient of H+ ions accumulated in the intermembrane space that directly powers ATP synthesis.
---

# Cell Structure & Energy

Eukaryotic cells rely on specialized organelles to maintain homeostasis, synthesize proteins, and harvest chemical energy. Understanding how membrane architecture connects to biochemical efficiency is one of the highest-yield topics on cellular biology exams.

## Mitochondria & Oxidative Phosphorylation

**Mitochondria** convert chemical energy from glucose and fatty acids into **ATP** (adenosine triphosphate), the primary energy currency of the cell. Unlike most organelles, mitochondria possess two membranes with distinct permeability profiles.

The **outer membrane** contains porin channels that allow small molecules and ions to pass freely. By contrast, the **inner membrane** is tightly impermeable and folds inward into sheet-like structures called **cristae**. These folds dramatically expand the surface area available for the electron transport chain.

> Key distinction: Cristae are not passive storage folds. They actively concentrate ATP synthase complexes and maintain the steep proton gradient required for chemiosmosis.

### The Proton Gradient

As electrons move along protein complexes I through IV inside the inner membrane, energy released from redox reactions pumps protons (\`H+\`) from the mitochondrial matrix into the intermembrane space.

This electrochemical difference creates the **proton-motive force**. Protons flow back into the matrix down their concentration gradient exclusively through **ATP synthase**, driving rotational catalysis that phosphorylates ADP into ATP.

| Complex | Primary Function | Pumps Protons |
| :--- | :--- | :--- |
| Complex I | Oxidizes NADH and transfers electrons to ubiquinone | Yes (4 H+) |
| Complex II | Oxidizes FADH2 (succinate dehydrogenase) | No |
| Complex III | Transfers electrons from ubiquinol to cytochrome c | Yes (4 H+) |
| Complex IV | Reduces oxygen to form water | Yes (2 H+) |

## Membrane Transport Overview

Cells regulate internal ion composition through three core transport mechanisms. Selecting the right mechanism depends on both concentration gradient direction and solute polarity.

- **Simple diffusion:** Small nonpolar molecules such as O2 and CO2 move down their gradient directly across the phospholipid bilayer with zero ATP cost.
- **Facilitated diffusion:** Charged or polar solutes cross via channel or carrier proteins, still moving passively down their electrochemical gradient.
- **Active transport:** Pumps such as the Na+/K+-ATPase hydrolyze ATP to move ions against their concentration gradient, stabilizing resting membrane potential.

\`\`\`text
Net reaction of aerobic respiration:
C6H12O6 + 6 O2  -->  6 CO2 + 6 H2O + ~30–32 ATP
\`\`\`

### Why Hypoxia Halts ATP Production

Oxygen serves as the **final electron acceptor** at Complex IV. Without oxygen, electrons back up along the entire chain, proton pumping ceases, and the cell must fall back on glycolysis alone—producing only 2 net ATP per glucose molecule alongside lactate accumulation.
`,
  },
  {
    id: 'study-retrieval-01',
    subject: 'Learning Science',
    rawMd: `---
id: study-retrieval-01
subject: Learning Science
topic: Active Recall & Spacing
tags: [memory, fsrs, metacognition]
source: study-guide
doubts:
  - term: retrieval strength
    answer: How easily you can actively reconstruct a concept from memory without looking at it—the strongest predictor of exam performance.
  - term: pretesting error signal
    answer: The heightened attention triggered after trying and failing to answer before reading the explanation, making the correction stick far better.
  - term: desirable difficulty
    answer: Intentional effortful spacing or testing that feels slightly harder during study but dramatically slows long-term forgetting.
---

# Active Recall & Spacing

Rereading highlighted textbooks produces a strong sense of **fluency**, which learners routinely mistake for durable mastery. Cognitive psychology distinguishes between *recognition familiarity* and *retrieval strength*—only the latter predicts exam performance under pressure.

## The Testing Effect

**Active retrieval** forces the brain to reconstruct a concept from partial cues rather than passively scanning the answer. Every successful retrieval strengthens the memory trace and creates richer semantic pathways to surrounding ideas.

Even an unsuccessful attempt helps: trying to answer *before* checking the source creates a **pretesting error signal** that focuses attention on the exact gap between what you know and what the passage states.

## Metacognitive Calibration

Students frequently overestimate how well they know material they just read. Pairing recall with a quick confidence check—**Guessing**, **Shaky**, or **Sure**—reveals dangerous blind spots.

> High-confidence errors (marking "Sure" and getting it wrong) are the strongest predictor of exam surprises. They also respond best to immediate corrective feedback.

### Distributed Practice

Spacing reviews across expanding intervals outperforms massed cramming because slight forgetting makes each subsequent retrieval effortful. **Desirable difficulty** triggers reconsolidation, slowing the decay curve after every review cycle.

| Review Strategy | Short-Term Feel | 30-Day Retention |
| :--- | :--- | :--- |
| Massed rereading | Easy, high confidence | Low |
| Highlighting only | Productive, tidy | Low |
| Spaced active recall | Effortful, slightly uncomfortable | High |

## Elaborative Interrogation

Asking *"Why does this mechanism work?"* or *"How does this connect to the previous heading?"* embeds isolated facts inside causal frameworks. When you encounter a confusing term, anchor its meaning directly to the chapter instead of memorizing a detached dictionary line.
`,
  },
]
