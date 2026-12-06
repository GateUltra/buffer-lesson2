(() => {
  const chapters = [
    ['Read the route','读懂走线'], ['Build the wire model','给导线建模'],
    ['Account for delay','拆解延迟'], ['Stretch the wire','把线拉长'],
    ['Design to a budget','按预算设计']
  ];
  const cue = (id, group, title, zhTitle, note, zhNote, en, zh) => ({
    id, chapter: { en: chapters[group][0], zh: chapters[group][1] },
    title: { en: title, zh: zhTitle }, note: { en: note, zh: zhNote }, en, zh
  });
  window.LESSON_CUES = [
    cue('fork',0,'Two branches, one question','两条支线，一个问题','Place a bet on the two branches.','猜猜两条支线的表现。',
      'Two wires leave the same node on a chip and travel the same distance. Would you expect their delays to match? Follow the fork on the workbench and keep your guess for later. Before we can decide where a buffer might help, we need a way to price a single piece of wire. We will use the three edges of a tiny net and check every number as we go.',
      '芯片上的两条导线从同一个结点出发，走过的距离也相同。你觉得它们的延迟一定相等吗？请看实验台上的这个分叉，把你的猜测先留在心里。要判断哪里值得插入缓冲器，我们首先得能算出一段导线要花多少传播时间。接下来就用这张小网络的三条边，一步一步核对计算。'),
    cue('net',0,'Follow one edge','只追踪一条边','One shared trunk, two branches.','一段主干，两条支线。',
      'The driver on the left sends a signal along the trunk to sink zero. Sink zero also marks the point where the net branches towards sinks one and two. The trunk is edge zero, and the lower and upper branches are edges one and two. Select just the lower branch. For this measurement the clock starts at its near end, so the trunk is outside our calculation.',
      '左边的驱动器沿着主干，把信号送到零号接收端。零号接收端同时也是这张网络的分叉点，接下来分别通向一号和二号接收端。我们把主干称为零号边，下方和上方的支线分别是一号边和二号边。现在只选中下面这条支线。本次计时从这条边的近端开始，因此不把前面的主干算进去。'),
    cue('distance',0,'Count the grid steps','数一数横纵格数','Four across and two down.','横向四格，向下两格。',
      'The lower sink is four columns to the right and two rows below the fork. Our routing model allows horizontal and vertical travel. Count four steps across and two steps down to get six units of Manhattan length. Traveling down first and then across gives exactly the same sum. A ruler placed diagonally between the pins would measure a shortcut that this routing model cannot take.',
      '下面的接收端位于分叉点右侧四列、下方两行。这个走线模型允许沿水平方向和竖直方向前进。横着走四格，再向下走两格，得到的曼哈顿长度就是六个单位。先向下再横着走，把这两段相加，答案完全一样。若把尺子斜放在两个引脚之间，量出的就是这种走线方式无法采用的一条近路。'),
    cue('tiles',1,'A wire has two properties','一段导线的两种属性','Every added tile contributes both.','每增加一格，两项都增加。',
      'Oliver Heaviside studied how signals travel along a telegraph line. To see why position matters, zoom in on one tile of our chip wire. Its resistance limits current along the wire. Its capacitance tells us how much charge is needed to change its voltage relative to its surroundings. Join two identical tiles and the second adds both resistance and capacitance. Follow the repeated symbols down the strip.',
      '奥利弗·亥维赛研究过信号如何沿电报线传播。要看出导线上不同位置有什么差别，先把芯片上的一格导线放大。它的电阻限制着沿导线流动的电流。它的电容告诉我们，要让导线相对于周围环境的电压发生变化，需要多少电荷。把两格完全一样的导线接起来，第二格又添了一份电阻和一份电容。现在沿着图上的导线看看这些重复出现的符号。'),
    cue('coefficients',1,'From a rate to a total','从单位参数到总量','Rate times length gives the total.','单位参数乘线长得到总量。',
      'The course gives us one resistance unit and one capacitance unit for each grid unit of wire. Switch to the four unit trunk. Multiplying each rate by four gives a total resistance of four and a wire capacitance of four. Select the six unit branch and both totals become six. The material settings stayed fixed while the selected length changed, which is what makes this a fair comparison.',
      '课程给定每个长度单位对应一个电阻单位和一个电容单位。我们切换到长度为四的主干。把两个单位参数分别乘以四，就得到总电阻四和导线电容四。再选中长度为六的支线，这两个总量都变成六。比较过程中我们只换了走线长度，材料参数一直相同，因此这些数值可以直接比较。'),
    cue('metal',1,'Change one property','每次只改一个参数','Change resistance and watch capacitance.','改变电阻率参数，留意电容。',
      'Suppose the same six unit route uses a wire with twice the resistance per unit length. Keep the capacitance rate fixed and predict the two readings before they settle. The resistance rises from six to twelve while the wire capacitance stays at six. This is a useful way to read a parameter table. A rate belongs to the wire technology, while the total also depends on the chosen geometry.',
      '假设长度为六的那条支线改用另一种导线，每单位长度的电阻增加一倍。请保持单位长度电容不动，先猜一猜两个读数会怎样变化。总电阻从六增至十二，而导线电容还是六。这正是阅读工艺参数表时值得养成的习惯。单位长度参数描述的是这种导线，而一整段导线的总量还取决于所选几何形状。'),
    cue('self',2,'Why half the wire capacitance?','为什么导线电容要折半？','Charge near the driver takes a shorter path.','靠近驱动端的电荷经过的电阻较小。',
      'Return both rates to one and look along the wire from its near end. Charge stored close to that end passes through very little wire resistance. Charge stored near the far end passes through almost all of it. For a uniform wire, averaging those paths gives a self delay contribution equal to the total resistance times half the wire capacitance. This is the first part of our Elmore estimate.',
      '把两个单位参数都恢复为一，再从近端沿着导线往远处看。给近端附近的导线电容充电，电流只需流经很小的一部分导线电阻。给远端附近的导线电容充电，电流几乎要流经整段导线电阻。对于均匀导线，把这些位置的贡献加起来，导线自身的延迟项等于总电阻乘以一半的导线电容。这就是埃尔莫延迟估算的第一项。'),
    cue('terminal',2,'The receiver is at the far end','接收端位于导线末端','The terminal load sees all of the wire resistance.','末端负载经过整段导线的电阻。',
      'Now attach the receiving pin at the far end. All of its charging current travels through the entire wire resistance. Its contribution is therefore resistance times the full terminal capacitance. For edge one, the wire term is six times three, or eighteen. The receiving pin contributes six times one and a half, or nine, so the isolated edge has an estimated delay of twenty seven.',
      '现在把接收引脚接到导线的最远端。给这个引脚充电的电流，都要流经整段导线的电阻。于是负载贡献的延迟等于总电阻乘以完整的末端电容。对于一号边，导线自身这一项是六乘三，等于十八。接收引脚则贡献六乘一点五，也就是九，两项合起来得到这条独立支线的估算延迟二十七。'),
    cue('siblings',2,'Resolve the opening question','验证开场的猜测','Match the wire, then compare the receivers.','保持导线相同，再比较接收端。',
      'Compare the two branches from the opening question. Both have length six, so both have a wire term of eighteen. The upper pin has a load of one point two, which contributes only seven point two more time units. Its estimate is twenty five point two against twenty seven on the lower branch. The difference comes entirely from the two receivers attached to otherwise equal wires.',
      '回到开场的问题，把分叉处伸出的两条支线放在一起。它们的长度都是六，所以各自的导线延迟项都是十八。上方引脚的负载为一点二，因此负载项只增加七点二个时间单位。上方支线合计为二十五点二，下方支线的结果则为二十七。这次差异完全来自两条相同长度导线末端所接的不同接收负载。'),
    cue('sweep',3,'Stretch a test wire','拉长一根测试线','Hold the pin load at one.','把末端负载固定为一。',
      'Lord Kelvin predicted that delay in a uniform telegraph cable would grow with the square of its length. Try that prediction on the wire term here, keeping the pin load at one. Stretch the lower branch from four to eight and both wire resistance and wire capacitance double. Their product makes the wire term grow from eight to thirty two. The load term only doubles, from four to eight, because the same receiver is still attached.',
      '开尔文勋爵预测，均匀电报电缆的信号延迟随长度的平方增长。先把引脚负载固定为一，看看芯片模型中导线自身的延迟项有没有这个规律。把下方支线从四格拉长到八格，总电阻和导线总电容都会翻倍。这两项相乘，导线自身的延迟项就从八变成三十二。末端始终接着同一个接收端，因此负载项只翻了一倍，从四变成八。'),
    cue('trend',3,'Read the bending curve','读懂向上弯曲的曲线','Double the length and inspect both terms.','线长翻倍，分别检查两项。',
      'Our two total delays are twelve and forty. Doubling length multiplied the wire term by four and the load term by two, so the total sits between those two scaling rules. Drag the marker halfway back and read the two contributions again. The straight part grows with length and the curved part grows with its square. This is why a long route deserves a second look before a buffering decision.',
      '两个位置的总延迟分别为十二和四十。线长翻倍让导线自身的延迟变为四倍，让负载项变为两倍，所以总延迟的增幅介于两者之间。把图上的标记往回拖到两点中间，再分别读取两个分量。直线那一项随长度成正比增长，弯曲的那一项则随长度的平方增长。因此在决定如何插入缓冲器之前，长导线值得专门检查。'),
    cue('budget',4,'Place a sink under budget','在预算内摆放接收端','Find the longest passing branch.','寻找满足预算的最长支线。',
      'Restore the lower pin to its course load of one and a half and use the original unit rates. Your design may spend at most twenty time units on this edge. Move the lower receiver to find the longest whole grid route that meets the budget. Try two different squares on the same length contour. If both routes have the same length, this model assigns them the same electrical cost.',
      '现在把下方引脚恢复为课程中一点五的负载，并恢复原始单位参数。你的设计在这条边上最多可以使用二十个时间单位。试着拖动下方接收端，找出在这项预算内能够采用的最长整数格走线。再试试同一条等长线上两个不同的落点。如果这两条路线长度相同，模型就会给出相同的电气代价。'),
    cue('handoff',4,'Carry the model forward','把模型带入下一步','Geometry, wire properties, then load.','先看几何，再看导线参数和负载。',
      'You can now check a wire estimate from the drawing alone. Count the grid steps, multiply by each material rate, then add the wire and load terms. Our estimate covers one uniform wire with an ideal source. Splitting a long wire into shorter driven sections reduces the quadratic wire contribution, but each buffer adds its own delay and input load. Keep this single-edge result as a baseline when you later compare buffered designs.',
      '现在你已经能从一张布局图出发，检查一段导线的延迟估算。先数走线格数，分别乘以单位长度的电阻和电容，再把导线项与负载项相加。这里算的是由理想信号源驱动的一段均匀导线。把长导线分成几段分别驱动，可以减小随长度平方增长的导线项，但每个缓冲器也会带来自身的延迟和输入负载。记住刚才算出的单段延迟，以后比较不同缓冲方案时就有了参照。')
  ];
})();
