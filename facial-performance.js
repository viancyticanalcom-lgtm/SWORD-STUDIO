/**
 * Lightweight procedural facial performance for HumanForge and generic morph rigs.
 * No cloud model is required: blink timing, expressions and speech shapes are local.
 */
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const EXPRESSION_PATTERNS={
  joy:/smile|happy|joy|cheekraise|mouthsmile|grin|mouth-corner-puller|mouth-elevation/i,
  sad:/sad|frown|browinnerup|mouthfrown|sorrow|mouth-depression|eyebrows-.*inner-up/i,
  anger:/angry|anger|browdown|scowl|snarl|eyebrows-.*down|mouth-compression/i,
  surprise:/surpris|astonish|browouterup|wideeye|eye-.*opened-up|eyebrows-.*up/i,
  fear:/fear|scared|browraise|mouthstretch|eyebrows-.*inner-up|eye-.*opened-up/i,
  disgust:/disgust|nosewrinkle|upperlipraise|nose-compression|nose-depression/i
};
const TONE_TO_EXPRESSION={warm:'joy',gentle:'joy',excited:'joy',serious:'neutral',angry:'anger',sad:'sad',surprised:'surprise',fearful:'fear',disgusted:'disgust',neutral:'neutral'};
export class FacialPerformanceController{
  constructor(root){
    this.targets=[];this.elapsed=0;this.nextBlink=3.1;this.blinkTime=-1;this.blinkDuration=.14;
    this.talking=false;this.emotion='neutral';this.tone='neutral';this.speechPhase=0;
    root?.traverse?.(object=>{
      const dict=object.morphTargetDictionary,values=object.morphTargetInfluences;
      if(!dict||!values)return;
      for(const [name,index] of Object.entries(dict))this.targets.push({object,index,name:name.toLowerCase(),base:values[index]||0});
    });
    this.blinkTargets=this.targets.filter(t=>/(blink|eye.*closure|eye.?close|eyelid.?close|eyes.?closed)/i.test(t.name));
    this.mouthTargets=this.targets.filter(t=>/(jaw.?open|mouth.?open|viseme|mouth.?funnel|mouth.?pucker|mouth.?pursing|mouth.?protusion|mouth.?part.?later|mouth.?compression|mouth.?retraction)/i.test(t.name));
    this.expressionTargets=this.targets.filter(t=>Object.values(EXPRESSION_PATTERNS).some(re=>re.test(t.name)));
  }
  setContext({emotion,tone,talking}={}){
    if(emotion&&['neutral','joy','sad','anger','surprise','fear','disgust'].includes(emotion))this.emotion=emotion;
    if(tone&&TONE_TO_EXPRESSION[tone])this.tone=tone;
    if(typeof talking==='boolean')this.talking=talking;
  }
  getStatus(){return{morphTargets:this.targets.length,blinkTargets:this.blinkTargets.length,expressionTargets:this.expressionTargets.length,mouthTargets:this.mouthTargets.length,blinkAvailable:this.blinkTargets.length>0,expressionsAvailable:this.expressionTargets.length>0,speechAvailable:this.mouthTargets.length>0};}
  update(delta,{talking=this.talking,emotion=this.emotion,tone=this.tone}={}){
    const dt=clamp(Number(delta)||0,0,.05);this.elapsed+=dt;this.speechPhase+=dt*(tone==='excited'?10:tone==='gentle'?5.2:7.1);
    if(this.blinkTime<0&&this.elapsed>=this.nextBlink){this.blinkTime=0;this.nextBlink=this.elapsed+3.0+((Math.sin(this.elapsed*12.7)+1)*.5)*2.8;}
    let blink=0;
    if(this.blinkTime>=0){this.blinkTime+=dt;const p=this.blinkTime/this.blinkDuration;blink=p<.5?smooth(p*2):1-smooth((p-.5)*2);if(p>=1)this.blinkTime=-1;}
    for(const target of this.blinkTargets)target.object.morphTargetInfluences[target.index]=Math.max(target.base,blink);
    const active=tone&&tone!=='neutral'?(TONE_TO_EXPRESSION[tone]||emotion||'neutral'):(emotion||this.emotion||'neutral');
    for(const target of this.expressionTargets){
      let value=0;
      for(const [key,re] of Object.entries(EXPRESSION_PATTERNS))if(key===active&&re.test(target.name))value=.48;
      if(active==='joy'&&/smile|happy|joy|grin|mouth-corner-puller/i.test(target.name))value=.62;
      target.object.morphTargetInfluences[target.index]=Math.max(target.base,value);
    }
    const speaking=!!talking,wave=.5+.5*Math.sin(this.speechPhase),vowel=Math.sin(this.speechPhase*1.73);
    for(const target of this.mouthTargets){
      let value=target.base;
      if(/viseme.*(aa|ah|a)/i.test(target.name))value=speaking?clamp(.12+wave*.52):0;
      else if(/viseme.*(oh|o)/i.test(target.name))value=speaking?clamp(.08+Math.max(0,vowel)*.42):0;
      else if(/viseme.*(ee|ih|i)/i.test(target.name))value=speaking?clamp(.05+Math.max(0,-vowel)*.34):0;
      else if(/jaw|mouth.?open/i.test(target.name))value=speaking?clamp(.08+wave*.3):(['surprise','fear'].includes(active)?.28:0);
      else if(/pursing|protusion|pucker|funnel/i.test(target.name))value=speaking?clamp(Math.max(0,-vowel)*.28):0;
      else if(/part.?later|compression|retraction/i.test(target.name))value=speaking?clamp(Math.max(0,vowel)*.18):0;
      target.object.morphTargetInfluences[target.index]=Math.max(target.base,value);
    }
  }
}
