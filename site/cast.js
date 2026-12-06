(() => {
  const pair = (en, zh) => ({ en, zh });
  const people = {
    heaviside: {
      name: pair('Oliver Heaviside', '奥利弗·亥维赛'),
      eyebrow: pair('STUDIO SCIENTIST', '工坊主讲'),
      role: pair('Telegraph engineer', '电报工程师'),
      bio: pair(
        'Heaviside studied how signals travel along a line. Here he follows the charge along one chip wire to explain why the near and far ends contribute differently to delay.',
        '亥维赛研究信号沿线路传播的规律。在工坊里，他带我们沿着芯片导线追踪充电电流，看清近端和远端的电容为何对延迟有不同的贡献。'
      ),
      source: 'https://mathshistory.st-andrews.ac.uk/Biographies/Heaviside/'
    },
    kelvin: {
      name: pair('Lord Kelvin', '开尔文勋爵'),
      eyebrow: pair('ENGINEERING TURN', '工程权衡'),
      role: pair('Cable physicist', '电缆物理学家'),
      bio: pair(
        'William Thomson, later Lord Kelvin, studied how signals slowed in submarine cables. His length-squared prediction motivates our test of the wire term on a chip.',
        '威廉·汤姆孙后来获封开尔文勋爵。他研究海底电缆的信号迟滞，预测均匀电缆的延迟随长度平方增长。这里我们在芯片上单独检验导线自身的延迟项。'
      ),
      source: 'https://doi.org/10.1098/rspl.1854.0093'
    }
  };

  // [lecturer, opening pose, optional progress at which the evidence settles, final pose]
  const directions = {
    fork: ['heaviside', 'ask'],
    net: ['heaviside', 'explain'],
    distance: ['heaviside', 'observe', 0.73, 'confirm'],
    tiles: ['heaviside', 'explain'],
    coefficients: ['heaviside', 'explain', 0.76, 'confirm'],
    metal: ['heaviside', 'ask', 0.76, 'confirm'],
    self: ['heaviside', 'explain'],
    terminal: ['heaviside', 'explain'],
    siblings: ['heaviside', 'observe', 0.73, 'confirm'],
    sweep: ['kelvin', 'warn', 0.25, 'explain'],
    trend: ['kelvin', 'explain', 0.80, 'confirm'],
    budget: ['kelvin', 'ask'],
    handoff: ['kelvin', 'explain', 0.68, 'warn']
  };

  function scene(cueIndex, progress = 0) {
    const id = window.LESSON_CUES[cueIndex].id;
    const [person, opening, changeAt = Infinity, ending] = directions[id];
    return { person, pose: progress >= changeAt ? ending : opening };
  }

  function lab(model, context = {}) {
    const { person } = scene(context.cueIndex ?? model.beat);
    if (context.dragging) return { person, pose: 'observe' };
    const checked = context.challengeResult ?? context.designResult;
    if (typeof checked === 'boolean') return { person, pose: checked ? 'confirm' : 'warn' };
    // The budget line is meaningful only on the specified edge with the assigned load and material.
    const poseByFeedback = {
      geometry: 'observe', wires: 'explain', self: 'explain', terminal: 'explain', sweep: 'explain',
      short: 'ask', boundary: 'confirm', over: 'warn'
    };
    return { person, pose: poseByFeedback[window.MENTOR.choose(model)] };
  }

  window.COURSE_CAST = { people, scene, lab,
    focus: (model, context) => window.LESSON.focus(model, context),
    demonstrate: (model, context) => window.LESSON.demonstrate(model, context)
  };
})();
