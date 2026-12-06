(() => {
  const bi=(en,zh)=>({en,zh});
  const lines={
    geometry:bi('Trace one horizontal run and one vertical run. Add their lengths before you calculate the wire properties.','沿着横向和纵向各走一段，把两个长度加在一起，再计算导线参数。'),
    wires:bi('Each extra grid step adds resistance and capacitance. Read the material rate before reading the total.','每增加一格，都增加电阻和电容。先看每格的参数，再看整条导线的总量。'),
    self:bi('For a uniform wire, charge near the entrance travels through less resistance. That is where the half factor comes from.','均匀导线近端的电容只经过一小部分导线电阻，这就解释了导线自身项里二分之一的来历。'),
    terminal:bi('The charge for the pin crosses the whole wire. Use the full terminal load for this contribution.','给末端引脚充电的电流流经整段导线，这一项要计入完整的负载电容。'),
    sweep:bi('Watch the curved trace as you change length. The wire term increases with the square of length.','改变线长时，观察那条弯曲的线。导线自身的延迟随长度的平方增长。'),
    short:bi('This placement has delay to spare. Try reaching a little farther while staying within the budget.','这个位置还有延迟余量。试着再走远一些，看看能否保持在预算以内。'),
    boundary:bi('You reached the boundary. Move to another point on the same contour and check that the delay stays the same.','你找到了预算边界。再换到等长线上的另一个位置，验证延迟能否保持不变。'),
    over:bi('This branch exceeds the budget. Shorten one grid step and check both contributions again.','这条支线超出延迟预算。缩短一格，再分别检查两项延迟。')
  };
  function choose(m){
    if(m.beat===11 && m.edge==='e1' && m.r===1 && m.c===1 && m.loads.e1===1.5){
      const length=Math.abs(m.x-5)+Math.abs(m.y-4);
      return length===5?'boundary':length<5?'short':'over';
    }
    if(m.view==='ledger')return m.term==='self'?'self':'terminal';
    if(m.view==='sweep')return 'sweep';
    return m.view==='strip'?'wires':'geometry';
  }
  window.MENTOR={lines,choose};
})();
