/* Review Reply Studio — pure logic (browser + Node). No network, no fake reviews. */
(function (root) {
  'use strict';

  var POSITIVE = ['excellent','amazing','great','good','best','love','loved','happy','satisfied','recommend','friendly','helpful','clean','fresh','delicious','fast','quick','professional','perfect','wonderful','fantastic','awesome','polite','comfortable','affordable','quality','acha','achha','behtareen','zabardast','khush','shukriya','mazedar','sasta','tez','saaf','pyara'];
  var NEGATIVE = ['bad','worst','poor','terrible','awful','rude','slow','dirty','expensive','overpriced','cold','stale','disappointed','disappointing','horrible','unprofessional','late','waiting','waited','ignored','broken','wrong','refund','complaint','never','avoid','kharab','bura','mehenga','mehnga','der','ganda','gandi','naraz','shikayat','bakwas','fazool'];
  var NEGATORS = ['not','no','never','nahi','nahin','bilkul nahi'];

  var TOPICS = {
    'Food / Product quality': ['food','taste','delicious','fresh','stale','cold','quality','product','khana','mazedar','taza'],
    'Staff & service': ['staff','service','rude','friendly','helpful','polite','waiter','reception','ignored','unprofessional'],
    'Price & billing': ['price','expensive','overpriced','cheap','affordable','bill','billing','charge','refund','mehenga','mehnga','sasta','paisa'],
    'Wait & speed': ['wait','waiting','waited','slow','late','fast','quick','delay','der','tez','queue'],
    'Cleanliness': ['clean','dirty','hygiene','washroom','saaf','ganda','gandi','safai'],
    'Delivery': ['delivery','delivered','rider','parcel','order arrived'],
    'Booking & appointment': ['booking','appointment','reserved','reservation','slot'],
    'Location & parking': ['parking','location','near','far','traffic']
  };

  function norm(s){ return String(s||'').toLowerCase(); }
  function words(s){ return norm(s).replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean); }

  function analyzeReview(text, stars) {
    text = String(text||''); var w = words(text); var lower = norm(text);
    var pos=0, neg=0, hits=[];
    w.forEach(function(word,i){
      var negated = i>0 && NEGATORS.indexOf(w[i-1])!==-1;
      if (POSITIVE.indexOf(word)!==-1){ if(negated){neg++;hits.push('not '+word);} else {pos++;hits.push(word);} }
      if (NEGATIVE.indexOf(word)!==-1){ if(negated){pos++;hits.push('not '+word);} else {neg++;hits.push(word);} }
    });
    var score = pos-neg;
    var sentiment = score>0?'positive':(score<0?'negative':'neutral');
    // Stars are a strong signal when text is thin/ambiguous.
    var s = Number(stars);
    if (s>=4 && sentiment==='neutral') sentiment='positive';
    if (s<=2 && sentiment==='neutral') sentiment='negative';
    if (s===3 && pos>0 && neg>0) sentiment='mixed';
    if (pos>0 && neg>0 && Math.abs(score)<=1 && s===3) sentiment='mixed';
    var topics=[];
    Object.keys(TOPICS).forEach(function(t){
      var found = TOPICS[t].filter(function(k){ return lower.indexOf(k)!==-1; });
      if(found.length) topics.push({topic:t, keywords:found});
    });
    var urgency = (s<=2 || sentiment==='negative') ? 'high' : (s===3 ? 'medium' : 'low');
    return {sentiment:sentiment, score:score, positiveHits:pos, negativeHits:neg,
      keywords:Array.from(new Set(hits)), topics:topics, urgency:urgency,
      wordCount:w.length,
      needsReply: true,
      suggestedTone: s<=2?'apologetic':(s===3?'professional':'warm')};
  }

  function firstName(name){ var n=String(name||'').trim(); return n? n.split(/\s+/)[0] : ''; }
  function topicPhrase(analysis, lang){
    if(!analysis || !analysis.topics.length) return '';
    var t = analysis.topics[0].topic.toLowerCase();
    return lang==='roman-urdu' ? ' Khaas tor par '+t+' ke baare mein aap ki raaye note kar li hai.'
                               : ' We especially noted your feedback about '+t+'.';
  }

  /* Star-aware, ethical replies. Never offers incentives to change/remove a review,
     never argues, never invents facts about the visit. */
  function generateReplies(opts){
    opts=opts||{};
    var business=String(opts.business||'our team').trim()||'our team';
    var name=firstName(opts.customer);
    var stars=Math.min(5,Math.max(1,Number(opts.stars)||5));
    var tone=['warm','professional','apologetic'].indexOf(opts.tone)!==-1?opts.tone:(stars<=2?'apologetic':'warm');
    var lang=opts.language==='roman-urdu'?'roman-urdu':'en';
    var contact=String(opts.contact||'').trim();
    var a=analyzeReview(opts.text||'',stars);
    var hi = name ? (lang==='roman-urdu'?'Assalam-o-Alaikum '+name+'!':'Hi '+name+',') : (lang==='roman-urdu'?'Assalam-o-Alaikum!':'Hello,');
    var tp=topicPhrase(a,lang);
    var contactLine = contact ? (lang==='roman-urdu'?' Aap hum se '+contact+' par rabta kar sakte hain.':' You can reach us at '+contact+'.') : '';
    var out=[];
    if(lang==='roman-urdu'){
      if(stars>=5){
        out=[hi+' '+business+' ko 5-star review dene ka bohat shukriya! Aap ki khushi hi hamari kamyabi hai.'+tp+' Dobara zaroor tashreef layein.',
             hi+' Aap ke pyare alfaaz ka dil se shukriya. '+business+' ki poori team aap ki khidmat mein hazir hai — agli dafa bhi aap ka intezaar rahega!',
             hi+' Shukriya! Aise reviews hamari team ka hosla barhatay hain. Agar koi dost ya family member ko recommend karna ho to humein khushi hogi.'];
      } else if(stars===4){
        out=[hi+' 4-star review aur aap ke waqt ka shukriya!'+tp+' Hum 5-star experience ke liye mazeed behtari par kaam kar rahe hain.',
             hi+' Shukriya ke aap ne apna tajurba share kiya. Jo cheez behtar ho sakti hai, woh humein zaroor batayein taake agli dafa aur acha experience dein.'];
      } else if(stars===3){
        out=[hi+' Apna honest feedback dene ka shukriya.'+tp+' Hum chahte hain ke aap ka agla tajurba behtar ho — kya aap tafseel share karenge ke kahan behtari ki gunjaish hai?'+contactLine,
             hi+' Shukriya. Aap ki raaye hamare liye ahem hai aur hum isay apni team ke saath discuss karenge taake service behtar ho sake.'];
      } else {
        out=[hi+' Aap ke tajurbay par humein dil se afsos hai, aur feedback dene ka shukriya.'+tp+' Yeh hamara standard nahi hai. Kya aap humein mauqa denge ke hum isay samajh kar durust kar saken?'+contactLine,
             hi+' Maazrat — aap ko woh experience nahi mila jis ke aap haqdaar thay. Hum isay seriously le rahe hain aur team ke saath review karenge.'+contactLine+' Aap ki tafseel hamari behtari mein madad karegi.'];
      }
    } else {
      if(stars>=5){
        out=[hi+' thank you so much for the 5-star review! It means a lot to everyone at '+business+'.'+tp+' We look forward to welcoming you again.',
             hi+' your kind words made our day — thank you! The '+business+' team works hard for moments like this, and we hope to see you again soon.',
             hi+' thank you for choosing '+business+' and for sharing your experience. If you know someone who would enjoy it too, we would be grateful for the recommendation.'];
      } else if(stars===4){
        out=[hi+' thank you for the 4-star review and for your time.'+tp+' We are working on the details that turn a good visit into a great one, and we hope to earn that fifth star next time.',
             hi+' thank you for sharing your experience with '+business+'. If there is anything we could do better, we would genuinely love to hear it.'];
      } else if(stars===3){
        out=[hi+' thank you for your honest feedback.'+tp+' We would like your next visit to be better — could you share a little more about what we can improve?'+contactLine,
             hi+' thank you for telling us how it went. Your feedback helps '+business+' improve, and we will discuss it with our team.'];
      } else {
        out=[hi+' we are truly sorry about your experience, and thank you for telling us.'+tp+' This is not the standard we aim for at '+business+'. Could you give us a chance to understand what happened and make it right?'+contactLine,
             hi+' please accept our apologies — you deserved better. We take this seriously and will review it with our team.'+contactLine+' Any detail you are willing to share will help us fix the root cause.'];
      }
    }
    if(tone==='professional' && stars>=4){
      out=out.map(function(r){ return r.replace('made our day — ','').replace('!','.') ; });
    }
    if(tone==='apologetic' && stars>=3){
      var prefix = lang==='roman-urdu' ? 'Agar kisi cheez mein kami reh gayi ho to maazrat. ' : 'If anything fell short, please accept our apologies. ';
      out=out.map(function(r){ return r+' '+prefix.trim(); });
    }
    return out;
  }

  function deescalationPlaybook(stars, analysis){
    var s=Number(stars)||3;
    var steps=[
      'Reply within 24 hours — speed shows you care; silence reads as indifference.',
      'Thank them for the feedback before anything else. Never argue, never blame the customer, never use sarcasm.',
      'Apologise for their experience (not "sorry you feel that way") and name the specific issue they raised.',
      'Move detail offline: invite them to WhatsApp/call/email so you can resolve it personally.',
      'Fix the root cause with your team and note what changed — then, only if genuinely resolved, you may politely let them know. Never offer money, discounts, or gifts in exchange for changing or removing a review.',
      'If the review is fake, abusive, or about the wrong business, report it through the platform instead of replying angrily — and keep a screenshot/record.'
    ];
    if(s<=2) steps.unshift('Treat this as urgent: assign one owner today and check whether other customers hit the same issue.');
    if(analysis && analysis.topics && analysis.topics.length)
      steps.push('Top theme detected: '+analysis.topics[0].topic+' — brief the relevant staff before the next shift.');
    return steps;
  }

  var TIMING = {
    'immediately':'Right after a great moment (checkout, delivery, finished appointment) — while the experience is fresh.',
    'same-evening':'Same evening, a few hours later — good for salons, clinics, and services people reflect on at home.',
    'next-day':'Next day — good for repairs, deliveries, and anything the customer needs to try first.',
    'after-resolution':'After a problem is fully resolved and the customer has confirmed they are happy — never before.'
  };

  function requestMessages(opts){
    opts=opts||{};
    var business=String(opts.business||'').trim();
    var name=firstName(opts.customer);
    var service=String(opts.service||'').trim();
    var link=String(opts.link||'').trim();
    var channel=['whatsapp','sms','email'].indexOf(opts.channel)!==-1?opts.channel:'whatsapp';
    var lang=opts.language==='roman-urdu'?'roman-urdu':'en';
    var timing=TIMING[opts.timing]?opts.timing:'same-evening';
    var errors=[];
    if(!business) errors.push('Business name is required.');
    if(link && !/^https?:\/\/\S+$/.test(link)) errors.push('Review link must start with http:// or https://.');
    if(errors.length) return {errors:errors, messages:[], timingAdvice:TIMING[timing]};
    var svc = service ? (lang==='roman-urdu'?' ('+service+')':' ('+service+')') : '';
    var linkPart = link ? ' '+link : '';
    var msgs=[];
    if(lang==='roman-urdu'){
      msgs=[
        'Assalam-o-Alaikum'+(name?' '+name:'')+'! '+business+' mein aane ka shukriya'+svc+'. Agar aap ka tajurba acha raha to kya aap 1 minute nikaal kar Google par honest review de sakte hain? Is se doosray customers ko madad milti hai.'+linkPart,
        'Assalam-o-Alaikum'+(name?' '+name:'')+', umeed hai aap khairiyat se honge. '+business+' ki service kaisi lagi? Aap ki honest raaye — achi ya buri — hamare liye qeemti hai. Review yahan dein:'+linkPart+' Shukriya!'
      ];
    } else {
      msgs=[
        'Hi'+(name?' '+name:'')+'! Thank you for choosing '+business+svc+'. If you have a minute, an honest Google review would really help other customers find us — and helps us improve.'+linkPart,
        'Hi'+(name?' '+name:'')+', we hope you enjoyed your visit to '+business+'. Would you mind sharing your honest experience in a quick review? Good or bad, we read every one.'+linkPart+' Thank you!'
      ];
    }
    if(channel==='email'){
      var subject = lang==='roman-urdu' ? 'Subject: '+business+' — aap ki raaye hamare liye ahem hai' : 'Subject: How was your visit to '+business+'?';
      msgs=msgs.map(function(m){ return subject+'\n\n'+m+'\n\n— Team '+business; });
    }
    if(channel==='sms'){
      msgs=msgs.map(function(m){ return m.length>320 ? m.slice(0,317)+'…' : m; });
    }
    return {errors:[], messages:msgs, timingAdvice:TIMING[timing],
      ethics:'Ask every happy customer the same way. Never buy reviews, never offer rewards for positive reviews, never ask only for 5 stars, and never write reviews for customers — that violates Google policy and can get listings penalised.'};
  }

  function validateReview(r){
    r=r||{}; var errors=[];
    if(!String(r.text||'').trim()) errors.push('Review text is required.');
    var s=Number(r.stars);
    if(!(s>=1&&s<=5&&Math.floor(s)===s)) errors.push('Stars must be a whole number from 1 to 5.');
    if(r.date && isNaN(Date.parse(r.date))) errors.push('Date is not valid.');
    return errors;
  }

  /* Import: JSON array, CSV (name,stars,date,source,text), or lines "Name | 5 | text". */
  function parseImport(input){
    var text=String(input||'').trim(); if(!text) return {reviews:[],errors:['Nothing to import.']};
    var reviews=[], errors=[];
    if(text[0]==='['){
      try{ var arr=JSON.parse(text);
        arr.forEach(function(r,i){ var v=validateReview(r); if(v.length) errors.push('Item '+(i+1)+': '+v.join(' '));
          else reviews.push(normalize(r)); });
      }catch(e){ errors.push('Invalid JSON: '+e.message); }
      return {reviews:reviews,errors:errors};
    }
    text.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean).forEach(function(line,i){
      if(/^name\s*[,|]/i.test(line)) return; // header
      var parts = line.indexOf('|')!==-1 ? line.split('|').map(function(p){return p.trim();})
                                         : splitCSV(line);
      var r;
      if(parts.length>=5) r={name:parts[0],stars:Number(parts[1]),date:parts[2],source:parts[3],text:parts.slice(4).join(', ')};
      else if(parts.length===3) r={name:parts[0],stars:Number(parts[1]),text:parts[2]};
      else if(parts.length===2 && /^[1-5]$/.test(parts[0])) r={name:'',stars:Number(parts[0]),text:parts[1]};
      else { errors.push('Line '+(i+1)+' not understood — use "Name | 5 | review text".'); return; }
      var v=validateReview(r); if(v.length) errors.push('Line '+(i+1)+': '+v.join(' ')); else reviews.push(normalize(r));
    });
    return {reviews:reviews,errors:errors};
  }
  function splitCSV(line){
    var out=[],cur='',q=false;
    for(var i=0;i<line.length;i++){ var c=line[i];
      if(c==='"'){ if(q&&line[i+1]==='"'){cur+='"';i++;} else q=!q; }
      else if(c===','&&!q){ out.push(cur.trim());cur=''; } else cur+=c; }
    out.push(cur.trim()); return out;
  }
  function normalize(r){
    return {id:r.id||('r'+Math.random().toString(36).slice(2,9)),
      name:String(r.name||'Anonymous').trim()||'Anonymous',
      stars:Number(r.stars), date:r.date||'', source:String(r.source||'Google'),
      text:String(r.text||'').trim(), responded:!!r.responded};
  }

  function analytics(reviews){
    reviews=reviews||[];
    var total=reviews.length;
    var dist={1:0,2:0,3:0,4:0,5:0}, sentiment={positive:0,negative:0,neutral:0,mixed:0}, topics={};
    var sum=0, responded=0;
    reviews.forEach(function(r){
      var s=Math.min(5,Math.max(1,Number(r.stars)||0)); if(s){dist[s]++;sum+=s;}
      if(r.responded) responded++;
      var a=analyzeReview(r.text,r.stars); sentiment[a.sentiment]++;
      a.topics.forEach(function(t){ topics[t.topic]=(topics[t.topic]||0)+1; });
    });
    var topTopics=Object.keys(topics).map(function(k){return {topic:k,count:topics[k]};})
      .sort(function(a,b){return b.count-a.count;});
    return {total:total, average:total?Math.round((sum/total)*10)/10:0,
      distribution:dist, sentiment:sentiment, topTopics:topTopics,
      responded:responded, responseRate:total?Math.round(responded/total*100):0,
      unanswered:total-responded,
      urgent:reviews.filter(function(r){return Number(r.stars)<=2&&!r.responded;}).length};
  }

  function csvEscape(v){ v=String(v==null?'':v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
  function toCSV(reviews){
    var rows=[['name','stars','date','source','responded','text']];
    (reviews||[]).forEach(function(r){ rows.push([r.name,r.stars,r.date||'',r.source||'',r.responded?'yes':'no',r.text]); });
    return rows.map(function(r){return r.map(csvEscape).join(',');}).join('\n');
  }

  var SAMPLE=[
    {name:'Ahmed Raza',stars:5,date:'2026-12-20',source:'Google',text:'Excellent service, friendly staff and very clean place. Best experience in Lahore, highly recommend!',responded:true},
    {name:'Fatima Noor',stars:4,date:'2026-12-21',source:'Google',text:'Good quality and polite staff, but waiting time was a bit long.',responded:false},
    {name:'Bilal Hussain',stars:2,date:'2026-12-22',source:'Google',text:'Staff was rude and service very slow. Waited 40 minutes, very disappointed.',responded:false},
    {name:'Ayesha Khan',stars:5,date:'2026-12-23',source:'Facebook',text:'Bohat acha experience tha, staff bohat helpful aur jagah saaf thi. Zabardast!',responded:false},
    {name:'Usman Tariq',stars:3,date:'2026-12-23',source:'Google',text:'Average. Food was fresh but price is expensive for the portion.',responded:false},
    {name:'Maryam Aslam',stars:1,date:'2026-12-24',source:'Google',text:'Worst experience. Dirty washroom, cold food, and nobody listened to my complaint. Never again.',responded:false}
  ];

  var api={analyzeReview:analyzeReview,generateReplies:generateReplies,
    deescalationPlaybook:deescalationPlaybook,requestMessages:requestMessages,
    validateReview:validateReview,parseImport:parseImport,analytics:analytics,
    toCSV:toCSV,normalize:normalize,SAMPLE:SAMPLE,TIMING:TIMING};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  root.ReviewLogic=api;
})(typeof window!=='undefined'?window:globalThis);
