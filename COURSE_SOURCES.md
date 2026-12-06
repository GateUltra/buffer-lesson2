# Buffer Insertion 02 · Wire R/C model

[GateUltra’s assignment, Issue 54](https://github.com/yongfu-li/eda-learning/issues/54) identifies Buffer Insertion Lesson 02. The instructor’s [browser lesson](https://yongfu-li.github.io/eda-learning/courses/learn_buffering/labs/wire-rc/index.html) and [pinned module](https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_buffering/module01-01-wire-rc) identify the subject as wire resistance and capacitance. The standalone lesson is for undergraduates encountering timing estimates for a wire for the first time.

## Sources and model

- The objective is to derive lumped resistance and capacitance from the Manhattan length of each edge. The official slides also name the isolated-segment Elmore estimate and pitfalls such as substituting Euclidean distance or dropping the load term. [Instructor transcript](https://github.com/yongfu-li/eda-learning/blob/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_buffering/module01-01-wire-rc/transcript.md) · [Exercises and worked baseline](https://github.com/yongfu-li/eda-learning/blob/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_buffering/module01-01-wire-rc/EXAMPLES.md)
- The original grid is 12 by 8. Driver D is at (1,4), S0 at (5,4), S1 at (9,2), and S2 at (9,6). The tree edges are D–S0, S0–S1 and S0–S2. Pin loads at S0, S1 and S2 are respectively 1.0, 1.5 and 1.2. Both per-unit wire coefficients default to 1. [Pinned network fixture](https://github.com/yongfu-li/eda-learning/blob/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_buffering/module01-01-wire-rc/examples/tiny_buf.json)
- Both course implementations use `R = rL`, `Cwire = cL` and `t = R × (Cwire/2 + Cload)`. The self term models uniformly distributed wire capacitance with ideal drive at the near end. The load term uses the entire wire resistance. Quantities have normalized units. [Published JavaScript functions](https://github.com/yongfu-li/eda-learning/blob/003bcd49e3794e6cfd2680181cdbd347d673ad07/platform/assets/buffering-core.js) · [Reference Python functions](https://github.com/yongfu-li/eda-learning/blob/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_buffering/common/solvers.py)

Each on-screen estimate isolates a single edge and the chosen load at its far end. In particular, the e0 reading uses S0’s local pin load of 1. Loading by wires and pins beyond S0 would have to be included in a full-tree estimate. The lesson states this scope in its script and model note. The moving markers identify geometry or a charging path schematically; they are not transient voltage simulations.

| Isolated edge | Length | R | Wire C | Pin load | Wire term | Pin term | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| e0 · D → S0 | 4 | 4 | 4 | 1 | 8 | 4 | 12 |
| e1 · S0 → S1 | 6 | 6 | 6 | 1.5 | 18 | 9 | 27 |
| e2 · S0 → S2 | 6 | 6 | 6 | 1.2 | 18 | 7.2 | 25.2 |

## The workshop lecturers

Oliver Heaviside leads chapters 01–03. His work on telegraph signals motivates breaking a line into small pieces and asking which resistance lies on each charging path. Here the workbench uses a uniform wire’s distributed resistance and capacitance. The repeated RC tiles connect a signal-line idea to a deliberately restricted chip model. The wire in his portrait cues the learner to trace that path. [University of St Andrews biography](https://mathshistory.st-andrews.ac.uk/Biographies/Heaviside/)

William Thomson, later Lord Kelvin, takes over once in chapter 04 and stays through the design brief and conclusion. His submarine cable analysis motivates the length sweep. With fixed per-unit-length resistance `r` and capacitance `c`, the characteristic time in the uniform RC cable model scales as `r c L²`. In this lesson’s modern Elmore estimate, the **wire contribution** is `r c L²/2` and a fixed terminal load adds `r L C_load`. Doubling length therefore quadruples one term and doubles the other. Splitting a wire into shorter driven sections trades a reduction in the quadratic wire term against each buffer’s delay and loading. The course calculates the original edge as a baseline for that comparison. [Thomson’s original telegraph paper](https://doi.org/10.1098/rspl.1854.0093) · [Historical analysis of the uniform-cable assumptions](https://www.cambridge.org/core/books/imperial-science/wildman-whitehouse-william-thomson-and-the-first-atlantic-cable/28CC0EE56CCC49F8170F92A364BBBEF9)

The two lecturers speak newly written workshop dialogue. The buffer token is Kelvin’s modern teaching prop. In `site/cast.js` a learner taking over keeps the lecturer from that chapter. Dragging brings an observing pose. The normal material and load settings in the design brief give a confirmation at the budget boundary and a warning beyond it. Adjusting a parameter outside the brief switches back to explanatory feedback. Checking the design brief runs its full grading rule.

## Experiments and design brief

The opening comparison uses the two equal-length branches to pose a prediction. Students measure grid steps, inspect a repeating wire tile, select either contribution to the Elmore estimate, sweep length with a fixed terminal load, and place a sink under a normalized delay budget. All curves, coloured components, commentary and grading read the same live model. Moving S1 for the two length-sweep examples changes the starter geometry. These examples set its terminal load to 1, giving delays of 12 at length 4 and 40 at length 8.

The contribution inspector adapts the teaching *method* of selecting one item in a calculation and seeing where it contributes on the drawing. FanqinZeng used this idea to inspect candidate-path contributions in Congestion 05. Here the selectable items are an RC wire’s own contribution and its far-end load. Each has an electrical highlight, a separate calculation and a contribution to the sum. The circuit symbols, inspector, narration, mathematical implementation and exercises were created for this course. [Classmate’s experiment](https://fanqinzeng.github.io/eda-congestion-lesson05/?lang=en) · [Congestion 05 assignment](https://github.com/yongfu-li/eda-learning/issues/43)

The design brief fixes e1 at unit wire rates and load 1.5. Its delay is `L²/2 + 1.5L`, increasing for positive length. At length 5 it reaches 20, and at length 6 it reaches 27. The model accepts all four available grid locations at Manhattan distance 5 from S0. The answer is a geometric constraint; grading accepts different correct placements and enforces the specified material and load.

Run the independent expectations from this course directory:

```powershell
node production/check_model.cjs
```

The editable module is in `site/lesson.js`. Each of the 13 entries in `site/cues.js` carries corresponding English and Mandarin narration, its own scientist note and a chapter heading. `site/mentor-lines.js` selects an offline recorded response from the model state. The common player handles playback, exact handoff, audio clocks, independently selectable captions and returning to the saved scene.
