(function(){
  var log=document.getElementById('log'),form=document.getElementById('form'),
      field=document.getElementById('field'),send=document.getElementById('send');
  var reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var A={}, current=null, busy=false;

  /* teclado decorativo: 14 teclas brancas, pretas nas posições de um piano real */
  var keys=document.getElementById('keys');
  if(keys){
    for(var i=0;i<14;i++){var w=document.createElement('div');w.className='w';keys.appendChild(w);
      if([0,1,3,4,5,7,8,10,11,12].indexOf(i)>-1){var k=document.createElement('div');k.className='k';k.style.left=((i+1)/14*100)+'%';keys.appendChild(k);}}
  }

  var L={assunto:'Assunto',tipo:'Tipo',uso:'Uso',cond:'Estado',orc:'Orçamento',tempo:'Período',ult:'Última afinação',quem:'Para quem',nivel:'Nível',quando:'Visita',contato:'Contato'};
  var order=['assunto','tipo','uso','cond','orc','tempo','ult','quem','nivel','quando','contato'];

  function hello(){var h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';}
  function ch(key,next,list){return {type:'choice',key:key,next:next,opts:list};}

  var F={
    start:{say:function(){return [hello()+'! Aqui é a Casa Allegro, loja de pianos em Brasília.','Para começar, como posso te chamar?']},
      ask:{type:'text',key:'nome',ph:'Seu nome',next:'menu'}},
    menu:{say:function(){return ['Prazer, '+A.nome+'. O que você procura hoje?']},
      ask:ch('assunto',null,[['Comprar um piano','buy_tipo'],['Alugar um piano','rent_tipo'],['Afinação e revisão','tune_tipo'],['Aulas de piano','les_quem'],['Visitar a loja','visit']])},

    buy_tipo:{say:function(){return ['Boa escolha. Que tipo de piano você tem em mente?']},
      ask:ch('tipo','buy_uso',[['Vertical','Vertical'],['De cauda','De cauda'],['Digital','Digital'],['Ainda não sei','Indefinido']])},
    buy_uso:{say:function(){return ['E onde ele vai ser tocado?']},
      ask:ch('uso','buy_cond',[['Estudo em casa'],['Palco ou gravação'],['Igreja ou escola'],['Presente ou decoração']])},
    buy_cond:{say:function(){return ['Prefere novo ou seminovo?']},
      ask:ch('cond','buy_orc',[['Novo'],['Seminovo revisado'],['Tanto faz']])},
    buy_orc:{say:function(){return ['Qual faixa de investimento faz sentido para você?']},
      ask:ch('orc','contato',[['Até R$ 15 mil'],['R$ 15 a 40 mil'],['R$ 40 a 100 mil'],['Acima de R$ 100 mil']])},

    rent_tipo:{say:function(){return ['Temos pianos para locação com entrega e retirada. Qual você quer?']},
      ask:ch('tipo','rent_tempo',[['Vertical'],['Digital'],['De cauda (sob consulta)','De cauda']])},
    rent_tempo:{say:function(){return ['Por quanto tempo você precisa?']},
      ask:ch('tempo','contato',[['1 a 3 meses'],['6 meses'],['12 meses ou mais']])},

    tune_tipo:{say:function(){return ['Nossa oficina atende em casa e na loja. Qual é o seu instrumento?']},
      ask:ch('tipo','tune_ult',[['Vertical'],['De cauda']])},
    tune_ult:{say:function(){return ['Quando foi a última afinação?']},
      ask:ch('ult','contato',[['Há menos de 1 ano'],['De 1 a 3 anos'],['Mais de 3 anos'],['Nunca afinei']])},

    les_quem:{say:function(){return ['Temos professores parceiros para todas as idades. As aulas são para quem?']},
      ask:ch('quem','les_nivel',[['Para mim'],['Para meu filho ou filha'],['Para uma turma']])},
    les_nivel:{say:function(){return ['E qual é o nível de partida?']},
      ask:ch('nivel','contato',[['Nunca toquei'],['Iniciante'],['Já toco um pouco']])},

    visit:{say:function(){return ['A loja abre de segunda a sábado, das 9h às 18h. Pode tocar os instrumentos à vontade.','Quando você pretende vir?']},
      ask:ch('quando','contato',[['Esta semana'],['Na próxima semana'],['Ainda vou decidir']])},

    contato:{say:function(){return ['Quase lá, '+A.nome+'. Qual telefone ou e-mail devo anotar para o retorno?']},
      ask:{type:'text',key:'contato',ph:'Telefone ou e-mail',next:'done',min:6,err:'Informe um telefone com DDD ou um e-mail válido.'}},
    done:{say:function(){
        var m=['Anotei tudo. Este é o resumo do seu pedido:'];return m;},
      summary:true}
  };

  function scroll(){log.scrollTop=log.scrollHeight;}
  function wait(ms){return new Promise(function(r){setTimeout(r,reduce?0:ms)});}
  function add(cls,text){var d=document.createElement('div');d.className='msg '+cls;d.textContent=text;log.appendChild(d);scroll();return d;}

  async function botSay(lines){
    for(var i=0;i<lines.length;i++){
      var t=document.createElement('div');t.className='msg bot typing';t.innerHTML='<span></span><span></span><span></span>';
      log.appendChild(t);scroll();
      await wait(450+Math.min(lines[i].length*9,700));
      t.remove();add('bot',lines[i]);
    }
  }

  function setInput(on,ph){field.disabled=!on;send.disabled=!on;field.placeholder=on?ph:'Escolha uma opção acima';if(on)field.focus({preventScroll:true});}

  function recommend(){
    if(A.assunto!=='Comprar um piano')return null;
    if(A.tipo==='Digital')return 'Para o seu perfil, vale tocar os digitais com teclado de martelos e pedal de três posições.';
    if(A.tipo==='De cauda')return 'Pianos de cauda pedem sala com bom pé-direito. Podemos medir o espaço na visita.';
    if(A.tipo==='Vertical')return 'Um vertical revisado cabe bem em casa e mantém a afinação por mais tempo.';
    return 'Na loja você toca verticais, caudas e digitais lado a lado e decide pelo som.';
  }

  function showSummary(){
    var box=document.createElement('div');box.className='summary';
    var h=document.createElement('h2');h.textContent='Resumo do pedido';box.appendChild(h);
    var dl=document.createElement('dl');
    var lines=[['Nome',A.nome]];
    order.forEach(function(k){if(A[k])lines.push([L[k],A[k]]);});
    lines.forEach(function(p){var dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=p[0];dd.textContent=p[1];dl.appendChild(dt);dl.appendChild(dd);});
    box.appendChild(dl);log.appendChild(box);scroll();
    return lines.map(function(p){return p[0]+': '+p[1];}).join('\n');
  }

  async function go(id){
    busy=true;current=id;setInput(false);
    var s=F[id];
    await botSay(s.say());
    if(s.summary){
      var text='Casa Allegro, pedido de atendimento\n'+showSummary();
      var r=recommend();if(r){await botSay([r]);}
      await botSay(['Copie o resumo e envie para a loja, ou comece outra conversa.']);
      var o=document.createElement('div');o.className='opts';
      var c=document.createElement('button');c.type='button';c.textContent='Copiar resumo';
      c.onclick=function(){
        function ok(){c.textContent='Resumo copiado';}
        try{navigator.clipboard.writeText(text).then(ok,function(){fallback();});}catch(e){fallback();}
        function fallback(){var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok();}catch(e){c.textContent='Selecione o texto do resumo';}ta.remove();}
      };
      var n=document.createElement('button');n.type='button';n.textContent='Nova conversa';n.onclick=restart;
      o.appendChild(c);o.appendChild(n);log.appendChild(o);scroll();busy=false;return;
    }
    var a=s.ask;
    if(a.type==='choice'){
      var box=document.createElement('div');box.className='opts';
      a.opts.forEach(function(p){
        var b=document.createElement('button');b.type='button';b.textContent=p[0];
        b.onclick=function(){if(busy)return;choose(a,p,box);};box.appendChild(b);
      });
      log.appendChild(box);scroll();
    }else{setInput(true,a.ph);}
    busy=false;
  }

  function choose(a,p,box){
    busy=true;box.remove();
    var value=p[2]||p[1]&&(F[p[1]]?p[0]:p[1])||p[0];
    var next=a.next||p[1];
    /* cada opção pode trazer o próximo passo (menu) ou um valor (demais) */
    if(!a.next){value=p[0];}else{value=p[1]&&!F[p[1]]?p[1]:p[0];}
    A[a.key]=value;add('me',p[0]);
    go(next);
  }

  form.addEventListener('submit',function(e){
    e.preventDefault();if(busy||field.disabled)return;
    var v=field.value.trim(),a=F[current].ask;
    if(!v)return;
    if(a.min&&v.length<a.min){busy=true;add('me',v);field.value='';botSay([a.err]).then(function(){busy=false;setInput(true,a.ph);});setInput(false);return;}
    A[a.key]=v.length>80?v.slice(0,80):v;field.value='';add('me',v);go(a.next);
  });

  function restart(){A={};log.innerHTML='';go('start');}
  go('start');
})();
