/* One short round on the grass between the lake and the front door. */
(() => {
  const {rest, between, mix} = window.MeadowRun;
  const {PI, sin} = Math;

  // Deal the whole round once. A slow frame or a resize must not change the target.
  function plan(faces, random = Math.random) {
    const take = list => list.splice(Math.floor(random()*list.length),1)[0];
    const deck = [], holes = [0,1,2], turns = [];
    let at = 1.62;
    for (let i=0; i<4; i++) {
      const target = take(holes.length ? holes : [0,1,2].filter(n=>n!==turns[i-1].target));
      if (deck.length<3) deck.push(...faces.filter(face=>!deck.includes(face)));
      turns.push({at,target,students:[take(deck),take(deck),take(deck)]});
      at += 1.38+random()*.18;
    }
    return turns;
  }

  function field({width,door,floor,z}) {
    const start=door+64*z, space=width-start;
    const s=Math.min(z*1.14,space/404);
    const left=start+42*s+(space-404*s)*.4;
    const holes=[0,1,2].map(i=>({
      x:left+122*i*s, y:floor-3*z+(i===1 ? 6 : -2)*s,
    }));
    // With the arm extended the mallet face is 63 units forward and 22 up.
    const stand=i=>rest(holes[i].x+78*s,holes[i].y-14*s,s,-1);
    return {s,holes,stand,watch:rest(door+35*z,floor+5*z,.71*z)};
  }

  function match(home,faces,mallet,bump,random) {
    const {c,joint,glints,draw}=home;
    const turns=plan(faces,random);
    const last=turns[turns.length-1];
    const duration=last.at+.93;

    function oval(x,y,w,h,color,angle=0) {
      c.fillStyle=color;
      c.beginPath();
      c.ellipse(x,y,w,h,angle,0,2*PI);
      c.fill();
    }
    function burrow(point,s,open,face,rise,hit) {
      if (!open) return;
      joint(point.x,point.y,0,()=>{
        c.scale(s*open,s*open);
        oval(0,5,42,11,"#381d3b55");
        oval(0,2,37,11,"#755044");
        oval(0,0,37,10,"#d59b6e");
        oval(0,0,32,8,"#402735");
        oval(0,2,30,6,"#26192c");
        if (face && rise>0) {
          const press=between(hit,0,.08)*(1-between(hit,.08,.23));
          const y=mix(31,-18,rise)+press*7;
          c.save();
          c.beginPath();
          c.moveTo(-32,0);
          c.quadraticCurveTo(0,14,32,0);
          c.lineTo(46,-82);
          c.lineTo(-46,-82);
          c.clip();
          joint(0,y,.09*sin(rise*5)+press*.15,()=>{
            c.scale(1+press*.09,1-press*.15);
            oval(0,0,24,24,"#fff1cb");
            c.save();
            oval(0,0,21.5,21.5,"#ffe1d9");
            c.clip();
            c.drawImage(face,-21.5,-21.5,43,43);
            c.restore();
            if (hit>0 && bump) joint(15,-16,.73,()=>{
              const pop=between(hit,0,.12)*(1+.17*sin(25*hit));
              c.scale(pop,pop);
              c.drawImage(bump,-23,-14,46,17.5);
            });
          });
          c.restore();
        }
        for (const side of [-1,1]) {
          oval(side*34,2,3,8,"#78a978",side*.7);
          oval(side*30,4,2.6,6,"#b2ce82",-side*.4);
          oval(side*34,1,2.4,2.4,"#ffd989");
          if (rise>.64) {
            const grip=between(rise,.64,.94);
            oval(side*16,5,6*grip,4.3*grip,"#bf825e");
            oval(side*16,3,5.8*grip,4*grip,"#ffdfac");
          }
        }
      });
      if (hit>=0) glints(point.x+14*s,point.y-36*s,37*s,hit/.42,false);
    }

    function professor(t,yard,width) {
      const {stand,s}=yard;
      let i=turns.findIndex(turn=>t<turn.at+.59);
      if (i<0) i=turns.length-1;
      const turn=turns[i], beat=t-turn.at;
      const to=stand(turn.target);
      const from=i ? stand(turns[i-1].target) : rest(width+50*s,to.y,s);
      const travel=between(beat,i ? -.79 : -turn.at,-.23);
      const run=between(travel,0,.12)*(1-between(travel,.78,1));
      const lift=between(beat,-.36,-.13)*(1-between(beat,-.13,0));
      const strike=between(beat,-.13,0)*(1-between(beat,0,.23));
      const toolSize=1.2*between(t,.48,1.08)*(1-between(t,last.at+.36,duration-.08));
      const pose=rest(mix(from.x,to.x,travel),mix(from.y,to.y,travel),s,
        from.x<to.x && run>.1 ? 1 : -1);
      pose.y-=s*(6*lift+4*sin(travel*PI));
      draw({...pose,run,phase:t*18,empty:true,dip:.36*strike,bow:.11*strike,
        tilt:.14*strike-.13*lift,tool:toolSize>0 ? {
          shoulder:-1.23-.11*strike-.35*lift, elbow:-.54+.18*strike-.42*lift,
          draw:()=>{
            c.rotate(-.15-.38*lift+.61*strike);
            c.scale(-toolSize,toolSize);
            c.drawImage(mallet,-34,-36,44,44);
          },
        } : null},false);
      return {beat,turn};
    }

    function play(t,layout) {
      const yard=field(layout);
      const {s,holes,watch}=yard;
      const {beat,turn}=professor(t,yard,layout.width);
      const enter=between(t,.14,1.49);
      const hop=sin(PI*between(beat,-.05,.42));
      const fox=rest(mix(layout.width+46*s,watch.x,enter),watch.y,watch.scale,enter<.99?-1:1);
      draw({...fox,y:fox.y-12*hop*s,phase:t*15,run:1-between(enter,.86,1),
        tilt:.12*sin(t*5),tuck:hop,reach:hop},true);
      const rise=between(beat,-.78,-.43);
      holes.forEach((point,n)=>{
        const open=between(t,.12+n*.09,.58+n*.09)*(1-between(t,last.at+.6,duration));
        const selected=n===turn.target;
        const hide=selected ? between(beat,.29,.57) : between(beat,.04,.32);
        burrow(point,s,open,turn.students[n],rise*(1-hide),selected ? beat : -1);
      });
    }
    function departure(layout,second) {
      const yard=field(layout);
      return second ? yard.watch : yard.stand(last.target);
    }
    return {duration,play,departure};
  }

  window.GardenMoles={match,field,plan};
})();
