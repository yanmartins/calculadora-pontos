  // ===== TEMA PRAIA: cenário 3D em WebGL =====
  // Duas origens de cenário: o resort autoral de 22e-resort-cena.js (op.gerar, tudo feito por código) ou, só
  // localmente, um modelo em local-assets/praia (cena.bin + cena.json) com texturas em local-assets/emerald.
  // Desenho: lotes com textura e cor por vértice (luz já "assada"), névoa até o céu, água com UV rolando, e por cima:
  // céu que acompanha a hora do dia (amanhecer, dia, pôr do sol, noite), sol/lua com reflexo na água e brilho de
  // lente, objetos animados (gaivotas, golfinhos, barco, bandeiras), luzes à noite, câmera com parallax do mouse
  // e um enquadramento por aba, e o anel que reage às batidas.
  // Primeira parte: abre o WebGL e só PEDE a compilação dos shaders, sem perguntar o resultado (perguntar trava a página
  // até acabar). O navegador compila em outra thread; pronto() avisa quando dá para usar. Sem a extensão, pronto() é
  // sempre verdadeiro e a espera acontece em confere(), já com o app na tela
  function praiaPrepara(cv, op) {
    op = op || {};
    var gl = cv.getContext('webgl', { antialias: !op.retro, alpha: false, preserveDrawingBuffer: !!op.preserve });
    if (!gl) return null;
    // vento: uw = (tempo, amplitude, frequência). Amplitude > 0 balança tudo junto (folhas); < 0 balança em
    // proporção ao u da textura (bandeiras: u 0 preso no mastro, 1 na ponta)
    var vs = 'attribute vec3 p;attribute vec2 t;attribute vec3 c;uniform mat4 m;uniform vec2 uo;uniform vec3 uw;varying vec2 vt;varying vec3 vc,vw;varying float vd,vy;' +
      'void main(){vec3 q=p;if(uw.y!=0.){float a=uw.y>0.?uw.y:-uw.y*t.x,ph=uw.x*uw.z+p.x*.07+p.z*.05-t.x*2.5*step(uw.y,0.);' +
      'q.x+=sin(ph)*a;q.z+=cos(ph*1.3)*a*.6;q.y+=sin(ph*1.7)*a*.35;}vec4 o=m*vec4(q,1.);gl_Position=o;vt=t+uo;vc=c;vd=o.w;vy=p.y;vw=p;}';
    // ul: luz do horário (multiplica); ue: 1 = luz própria (janelas acesas, céu, brilhos); uk: cor/alfa extra
    // uy: passada do espelho (descarta o que está abaixo da água); ur: lago com o reflexo da passada espelhada (s2)
    // tinta: troca a cor do próprio material pela cor do tema, antes da luz. A sombra e a textura ficam (o valor mais alto
    // do pixel é mantido) e o que é cinza, creme ou branco só muda se piso > 0. uc = cor + força (0 desliga); ud = segunda
    // cor, usada no que não era vermelho nem laranja (azul, verde, amarelo), + modo (0 as duas, 1 só a primeira, 2 só a segunda, 3 ou mais: colorido,
    // o matiz muda com o lugar); uh = direção do matiz que troca (x, y), abertura e piso; ui 1 = troca tudo menos ele; ug = ganho de luz
    var tinta = 'uniform vec4 uc,ud,uh;uniform float ui,ug;vec3 tinge(vec3 a){float M=max(a.r,max(a.g,a.b)),s=(M-min(a.r,min(a.g,a.b)))/max(M,.001);vec2 h=vec2(a.r-.5*(a.g+a.b),.866*(a.g-a.b));h/=max(length(h),.0001);' +
      'float j=smoothstep(uh.z,uh.z+(1.-uh.z)*.7,dot(h,uh.xy)+step(uh.z,-1.5)*9.)*smoothstep(.1,.22,s);j=mix(j,1.-j,ui);' +
      'vec3 c=ud.w>2.5?clamp(.5+.62*cos(6.283*(vw.x*.0052+vw.z*.0037+ud.w+vec3(0.,.33,.67))),0.,1.):mix(uc.rgb,ud.rgb,ud.w>1.5?1.:ud.w>.5?0.:(1.-smoothstep(.7,.88,h.x))*step(.12,s));' +
      'return mix(a,M*ug*mix(vec3(1.),c,max(min(1.,s*1.3),uh.w)),j*uc.w);}';
    var fs = 'precision mediump float;uniform sampler2D s,s2;uniform float ut,ua,ue,uy,ur;uniform vec3 nc,ul,ucam,usol;uniform vec2 nf,ures;uniform vec4 uk;varying vec2 vt;varying vec3 vc,vw;varying float vd,vy;' + tinta +
      'void main(){if(uy>.5&&vy<-.3)discard;vec4 k=ut>.5?texture2D(s,vt):vec4(1.);k*=uk;if(k.a<ua)discard;k.rgb*=vc;if(uc.w>0.)k.rgb=tinge(k.rgb);k.rgb*=mix(ul,vec3(1.),ue);' +
      // lago: reflexo com Fresnel (mais espelho olhando rente, mais transparente de cima) e brilho do sol na superfície
      'if(ur>.5){vec2 rp=vec2(sin(vt.y*37.+vt.x*9.),cos(vt.x*31.+vt.y*5.));vec3 V=normalize(ucam-vw);rp*=smoothstep(5.,22.,7000.*max(V.y,0.)/max(vd,1.));vec2 sc=gl_FragCoord.xy/ures+rp*.004;' +
      'float fr=.18+.8*pow(1.-max(V.y,0.),3.);k.rgb=mix(k.rgb,texture2D(s2,sc).rgb*ul,fr);k.a=max(k.a,.55+fr*.45);' +
      'vec2 rl=vec2(sin(vt.y*9.+vt.x*3.),cos(vt.x*8.-vt.y*4.));vec3 N=normalize(vec3(rp.x*.06+rl.x*.025,1.,rp.y*.06+rl.y*.025));float sp=pow(max(dot(reflect(-V,N),usol),0.),180.);k.rgb+=vec3(1.,.97,.88)*sp*.9;}' +
      'float f=clamp((vd-nf.x)/(nf.y-nf.x),0.,1.);gl_FragColor=vec4(mix(k.rgb,nc,f*f*(1.-ue*.6)),k.a);}';
    var ext = gl.getExtension('KHR_parallel_shader_compile'), pedidos = [];
    function sh(tp, src) { var s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    function pede(v, f) { var p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); pedidos.push({ p: p, s: [a, b] }); return p; }
    var o = { gl: gl, pr: pede(vs, fs) };
    if ((op.pos || op.voo) && gl.getExtension('WEBGL_depth_texture')) {   // op.voo: só durante o voo da câmera
      var vq = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
      var fB = 'precision mediump float;uniform sampler2D s;uniform vec2 d;uniform vec4 e;varying vec2 v;vec4 T(vec2 u){return texture2D(s,min(u,e.zw));}void main(){vec2 u=v*e.xy;vec4 c=T(u)*.227;' +
        'c+=(T(u+d*1.38)+T(u-d*1.38))*.316;c+=(T(u+d*3.23)+T(u-d*3.23))*.07;gl_FragColor=c;}';
      // FXAA simplificado: a cena no framebuffer não tem o antisserrilhado do navegador, então suaviza as bordas aqui
      var fC = 'precision mediump float;uniform sampler2D s,z,b;uniform vec4 k,e;uniform vec2 nf,px;uniform float voo,ceu;varying vec2 v;vec2 u;' +
        'float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}' +
        'vec4 T(vec2 q){return texture2D(s,min(q,e.zw));}vec3 fxaa(){vec3 cM=T(u).rgb,cNW=T(u+vec2(-1.,-1.)*px).rgb,cNE=T(u+vec2(1.,-1.)*px).rgb,cSW=T(u+vec2(-1.,1.)*px).rgb,cSE=T(u+vec2(1.,1.)*px).rgb;' +
        'float lM=lu(cM),lNW=lu(cNW),lNE=lu(cNE),lSW=lu(cSW),lSE=lu(cSE),mn=min(lM,min(min(lNW,lNE),min(lSW,lSE))),mx=max(lM,max(max(lNW,lNE),max(lSW,lSE)));' +
        'if(mx-mn<max(.04,mx*.12))return cM;vec2 d=vec2(-((lNW+lNE)-(lSW+lSE)),(lNW+lSW)-(lNE+lSE));float r=max((lNW+lNE+lSW+lSE)*.03,.008);' +
        'd=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.,8.)*px;vec3 a=.5*(T(u-d*.17).rgb+T(u+d*.17).rgb),b2=a*.5+.25*(T(u-d*.5).rgb+T(u+d*.5).rgb);' +
        'float lb=lu(b2);return(lb<mn||lb>mx)?a:b2;}' +
        'void main(){u=v*e.xy;vec3 c=fxaa(),bl=texture2D(b,v).rgb;' +
        'float z0=texture2D(z,min(u,e.zw)).r,d=z0*2.-1.,li=2.*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x));c=mix(c,bl,smoothstep(k.x,k.y,li)*k.z*(1.-ceu*step(.9999,z0)));' +
        'float bd=smoothstep(.2,.62,length((v-.5)*vec2(1.05,.8)))*voo;c=mix(c,bl,bd)*(1.-bd*.22*step(.001,k.z));' +   // em voo: bordas desfocadas e (só no Aero 3D) um pouco mais escuras, centro nítido
        'c+=max(bl-vec3(.72),0.)*k.w;gl_FragColor=vec4(c,1.);}';
      o.pB = pede(vq, fB); o.pC = pede(vq, fC);
    }
    // TV de tubo (op.retro). A imagem pequena é "desenhada" por um feixe: cada linha tem o centro forte e as bordas
    // suaves, e engrossa onde é clara (nas partes brancas quase fecha o vão). Contas em luz linear, como no fósforo.
    // u: ponto da tela já com a curva do vidro; r: tamanho da imagem pequena; b: a mesma imagem desfocada (halo)
    if (op.retro) {
      var vT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', prec = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
      o.pH = pede(vT, prec + 'uniform sampler2D s;uniform vec2 d,tela;uniform float corte;void main(){vec2 v=gl_FragCoord.xy/tela;vec3 c=vec3(0.);float n=0.;' +
        'for(int i=-4;i<=4;i++){float x=float(i),w=exp(-x*x*.14);vec3 a=texture2D(s,v+d*x).rgb;a=mix(a,a*a,corte);c+=a*w;n+=w;}gl_FragColor=vec4(c/n,1.);}');
      // primeira parte, só nas linhas da imagem pequena (largura cheia): pontilhado, sinal de vídeo e os três canhões
      o.pL = pede(vT, prec + 'uniform sampler2D s;uniform vec2 r;uniform float t,larg;' +
        'float b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}' +
        'float ac(vec2 a){vec3 q=fract(vec3(a.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}' +
        // um ponto da imagem pequena: 32 tons por cor com pontilhado, em luz linear
        'vec3 pt(vec2 q){vec3 c=texture2D(s,(q+.5)/r).rgb;c=floor(c*31.+b2(q*.5)*.25+b2(q))/31.;return c*c;}' +
        // uma linha: o brilho é nítido e a cor é borrada e atrasada (vídeo composto); os três canhões não batem exatamente
        'vec3 linha(float y,float x,float de){x+=(ac(vec2(y,floor(t*30.)))-.5)*.09;float x0=floor(x);vec3 l=vec3(0.),n=vec3(0.),m=vec3(0.);float k=0.;' +
        'for(int i=-2;i<=2;i++){float q=x0+float(i),d=q+.5-x;vec3 c=pt(vec2(q,y)),e=vec3(d-de,d,d+de),w=exp(-e*e*2.6);l+=c*w;n+=w;float z=exp(-(d+.7)*(d+.7)*.45);m+=c*z;k+=z;}' +
        'l/=n;m/=k;vec3 g=vec3(.299,.587,.114);float Y=dot(l,g);return max(mix(l,m+Y-dot(m,g),.55),0.);}' +
        'void main(){float x=gl_FragCoord.x/larg,p=x*2.-1.;gl_FragColor=vec4(sqrt(linha(floor(gl_FragCoord.y),x*r.x,.16+.3*p*p)),1.);}');
      // segunda parte, em tamanho cheio: vidro curvo, feixe, halo e fósforo
      o.pT = pede(vT, prec + 'uniform sampler2D s,b;uniform vec2 r,tela;uniform float t,voo;' +
        'float ac(vec2 a){vec3 q=fract(vec3(a.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}' +
        'vec3 linha(float y,float x){vec3 c=texture2D(s,vec2(x,(y+.5)/r.y)).rgb;return c*c;}' +
        'vec3 feixe(vec3 c,float d){vec3 g=mix(vec3(.32),vec3(.55),sqrt(clamp(c,0.,1.)));return c*exp(-d*d/(g*g));}' +
        'void main(){vec2 p=gl_FragCoord.xy/tela*2.-1.,c0=p;p*=(1.+p.yx*p.yx*vec2(.014,.022))/vec2(1.014,1.022);' +   // vidro curvo; a divisão encaixa os cantos na tela, sem borda preta
        'vec2 u=p*.5+.5;float yl=u.y*r.y-.5,y0=floor(yl),f=yl-y0;' +
        'vec3 c=feixe(linha(y0,u.x),f)+feixe(linha(y0+1.,u.x),1.-f);' +
        // halo da luz se espalhando no vidro
        'vec3 h=texture2D(b,u).rgb;c+=h*.06+max(h-.5,0.)*.34;' +
        // em voo: bordas desfocadas (a máscara do fósforo vem depois, então continua sendo uma TV)
        'float bd=smoothstep(.2,.62,length(c0*vec2(.525,.4)))*voo;c=mix(c,h*.85,bd*.9);' +
        // fósforo: trios vermelho/verde/azul, cada trio meio passo acima do vizinho; aparece mais no claro
        'vec2 F=floor(gl_FragCoord.xy);float m=mod(F.x,3.),tr=mod(floor(F.x/3.),2.),Y=clamp(dot(c,vec3(.33)),0.,1.),fo=mix(.2,.42,Y);' +
        'vec3 M=1.-fo*(1.-vec3(m<.5?1.:0.,m>.5&&m<1.5?1.:0.,m>1.5?1.:0.));if(mod(F.y+tr*3.,6.)<1.)M*=1.-fo*.4;c*=M*1.45;' +
        'c+=(ac(F+mod(floor(t*30.),61.)*17.)-.5)*.012;' +
        // vidro: reflexo leve no alto
        'c=sqrt(max(c,0.));c+=.05*smoothstep(.55,0.,length((c0-vec2(-.55,.78))*vec2(.75,1.7)));' +
        'gl_FragColor=vec4(c,1.);}');
    }
    // gel translúcido (losangos das horas no Aero 3D), por pixel: desenhado em duas camadas, o fundo por dentro e depois a
    // frente. Borda mais densa (Fresnel), luz que atravessa e acende o lado de baixo, reflexo do céu cortado e brilho vivo
    if (op.orbe) o.pG = pede('attribute vec3 p,n;uniform mat4 m,mm;varying vec3 N,W,O;void main(){N=mat3(mm)*n;W=(mm*vec4(p,1.)).xyz;O=p;gl_Position=m*vec4(p,1.);}',
      'precision mediump float;uniform vec3 olho,luz,sol;uniform vec4 gc;uniform float dentro;varying vec3 N,W,O;vec3 cor(vec3 c){float M=max(c.r,max(c.g,c.b)),s=(M-min(c.r,min(c.g,c.b)))/max(M,.001);return mix(c,M*mix(vec3(1.),gc.rgb,s),gc.w);}void main(){vec3 n=normalize(N),v=normalize(olho-W);float y=O.y/6.4;' +
      'if(dentro>.5){float q=max(dot(-n,-sol),0.);vec3 c=mix(vec3(.86,.34,.02),vec3(1.,.72,.16),.5-.5*y)+vec3(1.,.8,.35)*pow(q,3.)*.45;gl_FragColor=vec4(cor(c)*luz,.5);return;}' +
      'float nv=max(dot(n,v),0.),fr=pow(1.-nv,2.2);vec3 r=reflect(-v,n);' +
      'vec3 c=mix(vec3(1.,.5,.0),vec3(1.,.84,.2),smoothstep(.45,-.9,y));c=mix(c,vec3(.8,.3,.01),fr*.55);' +
      'c+=vec3(1.,.85,.4)*pow(max(dot(n,-sol),0.),2.)*.4;c=cor(c);' +
      'float ceu=smoothstep(.2,.26,r.y)*(.2+.4*smoothstep(.2,1.,r.y)),sp=smoothstep(.93,.975,dot(r,sol)),aro=smoothstep(.62,.95,1.-nv)*.5;' +
      'float a=.4+.42*fr;vec3 k=c*luz*a;float b=min(1.,ceu*.42+sp+aro*.5);k=mix(k,vec3(1.,1.,.97)*(.45+.55*luz),b);a=mix(a,1.,b);gl_FragColor=vec4(k,a);}');
    // pele molhada e brilhante (peixes do Aero 3D), por pixel: cor viva com luz suave, borda com o azul do céu, faixa de
    // reflexo no dorso e um ponto de brilho. A normal vem no lugar do uv (octaédrica); u somado de 4 marca nadadeira,
    // que é fina e só recebe um brilho leve. forca = opacidade: abaixo de 1 é a camada por cima da água: menos brilho, um pouco do tom da água e some rente à superfície
    if (op.orbe) o.pP = pede('attribute vec3 p,c;attribute vec2 t;uniform mat4 m,mm;uniform vec3 Q[9],D[9],T[9],olho;uniform vec4 nado;varying vec3 N,W,C;varying float F;void main(){F=step(2.,t.x);vec2 q=vec2(t.x-4.*F,t.y);vec3 n=vec3(q,1.-abs(q.x)-abs(q.y));' +
      'if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);n=normalize(n);vec3 o=p;' +
      // cauda batendo para os lados além da onda do corpo, e peitorais remando
      'if(o.z<-2.35){float k=-2.35-o.z,x=o.x,a=.55*sin(nado.y-5.86),ca=cos(a),sa=sin(a);o.x=x*ca+k*sa;o.z=-2.35-k*ca+x*sa;n.xz=vec2(n.x*ca-n.z*sa,n.z*ca+n.x*sa);}' +
      'o.y+=F*max(abs(o.x)-.55,0.)*sin(nado.y*.8)*.55;' +
      // cada ponto vai para o lugar da espinha que corresponde ao seu comprimento
      'float g=clamp((3.1-o.z)/7.7*8.,0.,7.999);int i=int(g);float f=g-float(i);vec3 e,la,fw;for(int j=0;j<8;j++)if(j==i){e=mix(Q[j],Q[j+1],f);la=mix(D[j],D[j+1],f);fw=mix(T[j],T[j+1],f);}' +
      'fw=normalize(fw);la=normalize(la-fw*dot(la,fw));vec3 up=cross(la,fw),w=e+(la*o.x+up*o.y)*nado.x-fw*max(-4.6-o.z,0.)*nado.x;' +
      'vec4 P=mm*vec4(w,1.);P.xyz+=normalize(olho-P.xyz)*nado.z;N=mat3(mm)*(la*n.x+up*n.y+fw*n.z);W=P.xyz;C=c;gl_Position=m*P;}',
      'precision mediump float;uniform vec3 olho2,luz,sol,nc;uniform vec2 nf;uniform float forca;varying vec3 N,W,C;varying float F;void main(){vec3 n=normalize(N),d=olho2-W,v=normalize(d);if(dot(n,v)<0.)n=-n;' +
      'float nv=dot(n,v),fr=pow(1.-nv,3.),di=dot(n,sol)*.5+.5,m=dot(C,vec3(.333));vec3 b=max(vec3(m)+(C-m)*1.18,0.),r=reflect(-v,n);' +
      'b*=mix(.5+.62*di*di,.92,F);b+=C*C*pow(1.-di,2.)*.22;' +
      'float faixa=smoothstep(.42,.6,r.y)*(1.-smoothstep(.86,.98,r.y))*.34,sp=smoothstep(.9,.965,dot(r,sol))*.95,l=mix(1.,.22,F);' +
      'vec3 g=vec3(.72,.9,1.)*(fr*.6+faixa)*l+vec3(1.,1.,.97)*sp*l;' +
      'float sub=step(forca,.99);vec3 k=b*luz+g*(.3+.7*luz)*(1.-sub*.55);k=mix(k,luz*vec3(.14,.5,.68),sub*.3);float f=clamp((length(d)-nf.x)/(nf.y-nf.x),0.,1.);gl_FragColor=vec4(mix(k,nc,f*f),min(1.,forca+dot(g,vec3(.2))*(1.-sub*.7))*mix(1.,smoothstep(.05,.3,v.y),sub));}');
    // bichos (borboletas e cisnes do Aero 3D): a malha fica parada na placa e cada parte do corpo segue um
    // "osso" (3 linhas de matriz em B). x = (osso, quanto dobra com o pescoço, quanto abre com a asa, luz: 0 corpo,
    // 1 asa fina que deixa passar luz, 2 sem luz). dob = (pescoço para baixo, para o lado, asas abertas, rabo). A luz é a
    // mesma conta do luzB (22f); modo 1 é a segunda passada das borboletas, só com o brilho de gel visto da câmera
    if (op.orbe) o.pA = pede('attribute vec3 p,c,n;attribute vec2 t;attribute vec4 x;uniform mat4 m;uniform vec4 B[39],dob;uniform vec3 olhoA,sA,bA;uniform float modo,bs;varying vec2 vt;varying vec3 vc,vw;varying float vd,vy;' +
      'void main(){vec3 q=p,N=n;' +
      'if(x.y>0.){float a=dob.x*x.y,b=dob.y*x.y,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);vec3 o=vec3(0.,1.3,2.6);q-=o;' +
      'q=vec3(q.x,q.y*ca-q.z*sa,q.y*sa+q.z*ca);q=vec3(q.x*cb+q.z*sb,q.y,-q.x*sb+q.z*cb)+o;N=vec3(N.x,N.y*ca-N.z*sa,N.y*sa+N.z*ca);N=vec3(N.x*cb+N.z*sb,N.y,-N.x*sb+N.z*cb);}' +
      'if(x.z!=0.){float a=dob.z*x.z,ca=cos(a),sa=sin(a);vec2 o=vec2(sign(x.z)*.7,1.55);q.xy-=o;q.xy=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca)+o;N.xy=vec2(N.x*ca-N.y*sa,N.x*sa+N.y*ca);}' +
      'q.x+=dob.w*max(-2.6-q.z,0.);int i=int(x.x+.5)*3;vec4 l0=B[i],l1=B[i+1],l2=B[i+2],h=vec4(q,1.);vec3 P=vec3(dot(l0,h),dot(l1,h),dot(l2,h));' +
      'N=normalize(vec3(dot(l0.xyz,N),dot(l1.xyz,N),dot(l2.xyz,N)));' +
      'if(modo>.5){vec3 V=normalize(olhoA-P);if(dot(N,V)<0.)N=-N;P+=N*.05;vc=vec3(.38+pow(max(dot(N,normalize(sA+V)),0.),30.)*1.3+pow(1.-abs(dot(N,V)),3.)*.35);}' +
      'else if(x.w>1.5)vc=c;else{float d=dot(N,sA),f=x.w>.5?.66+.38*abs(d)+.1*abs(N.y):.42+.55*max(d,0.)+.16*(.5+.5*N.y);vc=c*f+pow(max(dot(N,bA),0.),22.)*bs;}' +
      'gl_Position=m*vec4(P,1.);vt=t;vw=P;vy=P.y;vd=gl_Position.w;}', fs);
    o.pronto = function () { return !ext || pedidos.every(function (q) { return gl.getProgramParameter(q.p, ext.COMPLETION_STATUS_KHR); }); };
    o.confere = function () {
      pedidos.forEach(function (q) {
        if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(q.p) || q.s.map(function (s) { return gl.getShaderInfoLog(s); }).join(' '));
      });
    };
    return o;
  }
  // Segunda parte, com os shaders prontos: monta o cenário. As consultas aos programas ficam todas aqui no começo:
  // depois de enviar o mapa para a placa, qualquer pergunta a ela esperaria a fila inteira e travaria a página
  function praiaCena(cv, base, op, prep) {
    op = op || {}; prep = prep || praiaPrepara(cv, op);
    if (!prep) return null;
    var gl = prep.gl, pr = prep.pr, pB = prep.pB, pC = prep.pC;
    prep.confere(); gl.useProgram(pr);
    var L = {}; ['p', 't', 'c'].forEach(function (k) { L[k] = gl.getAttribLocation(pr, k); });
    ['m', 'uo', 'uw', 's', 's2', 'ut', 'ua', 'ue', 'uy', 'ur', 'nc', 'ul', 'ucam', 'usol', 'nf', 'ures', 'uk', 'uc', 'ud', 'uh', 'ui', 'ug'].forEach(function (k) { L[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(L.s2, 1);
    var lB = null, lC = null;
    if (pB) {
      lB = { p: gl.getAttribLocation(pB, 'p'), s: gl.getUniformLocation(pB, 's'), d: gl.getUniformLocation(pB, 'd'), e: gl.getUniformLocation(pB, 'e') };
      lC = { p: gl.getAttribLocation(pC, 'p'), s: gl.getUniformLocation(pC, 's'), z: gl.getUniformLocation(pC, 'z'), b: gl.getUniformLocation(pC, 'b'), k: gl.getUniformLocation(pC, 'k'), nf: gl.getUniformLocation(pC, 'nf'), px: gl.getUniformLocation(pC, 'px'), e: gl.getUniformLocation(pC, 'e'), ceu: gl.getUniformLocation(pC, 'ceu'), voo: gl.getUniformLocation(pC, 'voo') };
    }
    gl.enable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    // ---- matemática mínima (colunas, como o GL) ----
    function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
    function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
    function ortho(w, h, n, f) { return new Float32Array([2 / w, 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); }
    function look(e, c) {
      var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(z[0], z[1], z[2]); z = z.map(function (v) { return v / l; });
      var up = Math.abs(z[1]) > .99 ? [0, 0, -1] : [0, 1, 0];
      var x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; l = Math.hypot(x[0], x[1], x[2]); x = x.map(function (v) { return v / l; });
      var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      function d(a) { return -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]); }
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]);
    }
    // matriz de modelo: posição, giro em Y (yaw), inclinação em X (pitch) e Z (roll), escala
    function modelo(x, y, z, yaw, pitch, roll, s) {
      s = s || 1; var a = yaw || 0, b = pitch || 0, g = roll || 0;
      var T = new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, x, y, z, 1]);
      var Ry = new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
      var Rx = new Float32Array([1, 0, 0, 0, 0, Math.cos(b), Math.sin(b), 0, 0, -Math.sin(b), Math.cos(b), 0, 0, 0, 0, 1]);
      var Rz = new Float32Array([Math.cos(g), Math.sin(g), 0, 0, -Math.sin(g), Math.cos(g), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      return mul(T, mul(Ry, mul(Rx, Rz)));
    }

    // ---- malhas: [x,y,z,u,v,r,g,b] por vértice ----
    var lotes = [], texCache = {};
    // no Aero 3D o mapa inteiro mora numa placa só: as malhas paradas e opacas são repartidas em blocos vizinhos (metades
    // sucessivas em x ou z), cada um com a sua caixa, e desenha() só manda os que estão no campo de visão. As transparentes
    // dependem da ordem dos triângulos: ficam inteiras, com uma caixa só. bl: [início, vértices, mínimos, máximos] por bloco
    function caixaDe(arr, i0, n, fol, bl) {
      var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
      for (var i = i0; i < i0 + n; i++) for (var k = 0; k < 3; k++) { var v = arr[i * 8 + k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; }
      bl.push(i0, n, a[0] - fol, a[1] - fol, a[2] - fol, b[0] + fol, b[1] + fol, b[2] + fol);
    }
    function reparte(arr, fol, bl) {
      var T = arr.length / 24, ids = new Uint32Array(T), tmp = new Uint32Array(T), cx = new Float32Array(T), cz = new Float32Array(T), novo = new Float32Array(arr.length), fins = [];
      for (var i = 0; i < T; i++) { var o = i * 24; ids[i] = i; cx[i] = (arr[o] + arr[o + 8] + arr[o + 16]) / 3; cz[i] = (arr[o + 2] + arr[o + 10] + arr[o + 18]) / 3; }
      (function parte(a, b, fundo) {
        if (b - a <= 300 || fundo > 16) { fins.push([a, b]); return; }
        var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i, k;
        for (i = a; i < b; i++) { k = ids[i]; x0 = Math.min(x0, cx[k]); x1 = Math.max(x1, cx[k]); z0 = Math.min(z0, cz[k]); z1 = Math.max(z1, cz[k]); }
        var c = x1 - x0 > z1 - z0 ? cx : cz, meio = c === cx ? (x0 + x1) / 2 : (z0 + z1) / 2, e = a, d = 0;
        for (i = a; i < b; i++) { k = ids[i]; if (c[k] < meio) ids[e++] = k; else tmp[d++] = k; }
        ids.set(tmp.subarray(0, d), e);
        if (e === a || e === b) { fins.push([a, b]); return; }
        parte(a, e, fundo + 1); parte(e, b, fundo + 1);
      })(0, T, 0);
      for (i = 0; i < T; i++) novo.set(arr.subarray(ids[i] * 24, ids[i] * 24 + 24), i * 24);
      fins.forEach(function (f) { caixaDe(novo, f[0] * 3, (f[1] - f[0]) * 3, fol, bl); });
      return novo;
    }
    function malha(arr, tex, extra) {
      var ex = extra || {}, bl = null;
      if (op.pos && !ex.dinamica && !ex.ceu && arr.length >= 24) {
        var fol = Math.abs(ex.vento || 0) * 1.1 + .05; bl = [];
        if (ex.refl) for (var i = 0, nv = arr.length / 8; i < nv; i += 60) caixaDe(arr, i, Math.min(60, nv - i), fol, bl);   // o lago: caixas pequenas, para saber onde ele aparece na tela
        else if (!ex.a && arr.length / 8 > 1500) arr = reparte(arr, fol, bl);
        else if (ex.a) for (var i2 = 0, n2 = arr.length / 8; i2 < n2; i2 += 300) caixaDe(arr, i2, Math.min(300, n2 - i2), fol, bl);   // transparentes: em pedaços, sem trocar a ordem
        else caixaDe(arr, 0, arr.length / 8, fol, bl);
      }
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, ex.dinamica ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      var l = { buf: b, n: arr.length / 8, tex: tex || null, a: 'o', agua: 0, mat: null, bl: bl }; for (var k in ex) l[k] = ex[k]; return l;
    }
    // malha dos bichos: 15 números por vértice (posição, uv, cor, normal e x do shader pA)
    function malhaViva(arr, extra) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      return Object.assign({ buf: b, n: arr.length / 15 }, extra || {});
    }
    // campo de visão: 6 planos tirados da matriz (no espaço da própria malha). recorte = pedaço da tela que interessa,
    // usado no reflexo (só onde há lago), que também dispensa o que está abaixo da água
    var recorte = null, plM = null, plR = null, plV = null;
    function planos(m) {
      if (m === plM && recorte === plR) return plV;
      var r = recorte || [-1, 1, -1, 1], o = [], lin = function (k) { return [m[k], m[4 + k], m[8 + k], m[12 + k]]; }, X = lin(0), Y = lin(1), Z = lin(2), Q = lin(3);
      function poe(a, fa, fb) { var v = [0, 1, 2, 3].map(function (i) { return a[i] * fa + Q[i] * fb; }), l = Math.hypot(v[0], v[1], v[2]) || 1; o.push(v[0] / l, v[1] / l, v[2] / l, v[3] / l); }
      poe(X, 1, -r[0]); poe(X, -1, r[1]); poe(Y, 1, -r[2]); poe(Y, -1, r[3]); poe(Z, 1, 1); poe(Z, -1, 1);
      if (recorte) o.push(0, 1, 0, .3);
      plM = m; plR = recorte; return (plV = o);
    }
    function caixaVe(pl, bl, i) {
      for (var k = 0; k < pl.length; k += 4) if (pl[k] * bl[pl[k] > 0 ? i + 5 : i + 2] + pl[k + 1] * bl[pl[k + 1] > 0 ? i + 6 : i + 3] + pl[k + 2] * bl[pl[k + 2] > 0 ? i + 7 : i + 4] + pl[k + 3] < 0) return false;
      return true;
    }
    var vista = null;   // planos da câmera no quadro atual
    function ve(x, y, z, r) { if (vista) for (var k = 0; k < 24; k += 4) if (vista[k] * x + vista[k + 1] * y + vista[k + 2] * z + vista[k + 3] < -r) return false; return true; }
    // onde a água do lago aparece na tela: [x0, x1, y0, y1] com folga para as ondinhas, ou null se não aparece
    function telaLago(PV) {
      var r = null, pl = planos(PV);
      lotes.forEach(function (l) {
        if (!l.refl || !l.bl) return;
        for (var i = 0; i < l.bl.length; i += 8) {
          if (!caixaVe(pl, l.bl, i)) continue;
          r = r || [1, -1, 1, -1];
          for (var q = 0; q < 8; q++) {
            var x = l.bl[i + (q & 1 ? 5 : 2)], y = l.bl[i + (q & 2 ? 6 : 3)], z = l.bl[i + (q & 4 ? 7 : 4)], w = PV[3] * x + PV[7] * y + PV[11] * z + PV[15];
            if (w < 2) { r[0] = -1; r[1] = 1; r[2] = -1; continue; }   // passa por baixo da câmera: vai até o pé da tela
            var sx = (PV[0] * x + PV[4] * y + PV[8] * z + PV[12]) / w, sy = (PV[1] * x + PV[5] * y + PV[9] * z + PV[13]) / w;
            r[0] = Math.min(r[0], sx); r[1] = Math.max(r[1], sx); r[2] = Math.min(r[2], sy); r[3] = Math.max(r[3], sy);
          }
        }
      });
      return r && [Math.max(-1, r[0] - .03), Math.min(1, r[1] + .03), Math.max(-1, r[2] - .03), Math.min(1, r[3] + .03)];
    }
    function atualiza(l, arr) { gl.bindBuffer(gl.ARRAY_BUFFER, l.buf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW); l.n = arr.length / 8; l.bl = null; }
    function textura(url, cb) {
      if (texCache[url]) return texCache[url];
      var tx = gl.createTexture(); texCache[url] = tx;
      gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
      var im = new Image(); im.onload = function () {
        gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        var pot = !(im.width & (im.width - 1)) && !(im.height & (im.height - 1));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (pot) gl.generateMipmap(gl.TEXTURE_2D);
        if (cb) cb();
      };
      im.src = url; return tx;
    }

    // ---- objetos gerados no estilo dos jogos 3D do fim dos anos 90: poucos polígonos, texturas pequenas
    // pintadas num canvas (sem suavizar ao ampliar) e luz "assada" nos vértices, de um sol fixo ----
    var SOL = (function () { var v = [-.45, .8, .4], l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); })();
    function push(a, p, u, c) { a.push(p[0], p[1], p[2], u[0], u[1], c[0], c[1], c[2]); }
    // triângulo com sombreado plano: normal da face contra o sol (os dois lados iluminados, como folha fina)
    function triL(a, p1, p2, p3, u1, u2, u3, cor, amb) {
      var ux = p2[0] - p1[0], uy = p2[1] - p1[1], uz = p2[2] - p1[2], vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
      var d = Math.abs((nx * SOL[0] + ny * SOL[1] + nz * SOL[2]) / nl), k = (amb == null ? .5 : amb) + (1 - (amb == null ? .5 : amb)) * d;
      var c = [cor[0] * k * tint[0], cor[1] * k * tint[1], cor[2] * k * tint[2]];
      push(a, p1, u1, c); push(a, p2, u2, c); push(a, p3, u3, c);
    }
    function quadL(a, p00, p10, p11, p01, u0, u1, v0, v1, cor, amb) {
      triL(a, p00, p10, p11, [u0, v0], [u1, v0], [u1, v1], cor, amb); triL(a, p00, p11, p01, [u0, v0], [u1, v1], [u0, v1], cor, amb);
    }
    function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
    // textura de console antigo: no máximo 128 (céu 256) de largura e 16 tons por cor, com pontilhado nas passagens
    function epoca(c) {
      var w = c.width, h = c.height, d = w >= 512 || w > 128 ? 2 : 1, n = document.createElement('canvas'); n.width = w / d; n.height = h / d;
      var x = n.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, n.width, n.height);
      var im = x.getImageData(0, 0, n.width, n.height), a = im.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], N = w >= 512 ? 31 : 15;
      for (var i = 0; i < a.length; i += 4) {
        var q = i / 4, b = (B[(q % n.width & 3) + ((q / n.width | 0) & 3) * 4] + .5) / 16;
        for (var k = 0; k < 3; k++) a[i + k] = Math.min(N, Math.floor(a[i + k] / 255 * N + b)) * 255 / N;
      }
      x.putImageData(im, 0, 0); return n;
    }
    // folhas e flores recortadas: as versões reduzidas são feitas aqui, e não pela placa. A cor das folhas se espalha pelo
    // transparente (senão a borda puxa para o preto) e o recorte de cada tamanho mantém a mesma área cheia do original
    // (senão folhas e troncos finos somem de longe)
    function texRecorte(c, w, h) {
      var d = c.getContext('2d').getImageData(0, 0, w, h).data, tx = gl.createTexture(), niv = 0, n = w * h, i, k, R = 0, G = 0, B = 0, S = 0, cheio = 0;
      for (i = 0; i < n * 4; i += 4) { var a = d[i + 3]; R += d[i] * a; G += d[i + 1] * a; B += d[i + 2] * a; S += a; if (a > 127) cheio++; }
      S = S || 1; cheio /= n;
      var f = new Float32Array(n * 4);   // cor já multiplicada pelo alfa: a média não puxa para o preto
      for (i = 0; i < n * 4; i += 4) { f[i + 3] = d[i + 3] / 255; for (k = 0; k < 3; k++) f[i + k] = d[i + k] * f[i + 3]; }
      gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      for (;;) {
        var g = 1, u = new Uint8ClampedArray(w * h * 4), ord, corte;
        if (niv) { ord = []; for (i = 3; i < f.length; i += 4) ord.push(f[i]); ord.sort(function (x, y) { return y - x; }); corte = ord[Math.min(ord.length - 1, Math.round(cheio * ord.length))]; g = Math.min(4, .5 / Math.max(.02, corte)); }
        for (i = 0; i < f.length; i += 4) {
          var al = f[i + 3]; u[i + 3] = Math.min(255, al * g * 255);
          if (al > .004) for (k = 0; k < 3; k++) u[i + k] = f[i + k] / al; else { u[i] = R / S; u[i + 1] = G / S; u[i + 2] = B / S; }
        }
        gl.texImage2D(gl.TEXTURE_2D, niv, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, new ImageData(u, w, h));
        if (w === 1 && h === 1) break;
        var w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), m = new Float32Array(w2 * h2 * 4), px = w > 1 ? 1 : 0, py = h > 1 ? 1 : 0;
        for (var y = 0; y < h2; y++) for (var x = 0; x < w2; x++) for (k = 0; k < 4; k++) {
          var x0 = x << px, y0 = y << py; m[(y * w2 + x) * 4 + k] = (f[(y0 * w + x0) * 4 + k] + f[(y0 * w + x0 + px) * 4 + k] + f[((y0 + py) * w + x0) * 4 + k] + f[((y0 + py) * w + x0 + px) * 4 + k]) / 4;
        }
        f = m; w = w2; h = h2; niv++;
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return tx;
    }
    function texCanvas(w, h, pinta, repete) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d', { willReadFrequently: true }), w, h);
      if (op.retro && repete) c = epoca(c);
      if (repete === 'recorte') return texRecorte(c, w, h);
      var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      var wr = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE;   // repete 'x': ladrilha só na horizontal
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repete === 'x' ? gl.CLAMP_TO_EDGE : wr);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, op.retro && repete && w < 512 ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D); return tx;
    }
    // casca do coqueiro: anéis escuros e fibras, ladrilhável na vertical
    var TX_TRONCO = texCanvas(32, 64, function (x, w, h) {
      var r = rnd(3); x.fillStyle = '#6f6656'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 300; i++) { var v = 80 + r() * 60 | 0; x.fillStyle = 'rgba(' + (v + 15) + ',' + (v + 5) + ',' + (v - 15) + ',.5)'; x.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 6); }
      for (var y = 0; y < h; y += 8) { x.fillStyle = 'rgba(45,38,28,.45)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(190,175,150,.25)'; x.fillRect(0, y + 2, w, 1); }
    }, true);
    // folha do coqueiro: nervura central e folíolos em diagonal, fundo transparente (recorte por alfa)
    var TX_FOLHA = texCanvas(64, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h); var r = rnd(11);
      for (var y = 4; y < h; y += op.pos ? 7 : 3) {
        var f = y / h, larg = w * .5 * Math.sin(Math.PI * Math.min(1, f * 1.1 + .04)) * (.85 + r() * .15);
        [-1, 1].forEach(function (s) {
          var g = 120 + r() * 60 | 0; x.strokeStyle = 'rgb(' + (30 + r() * 30 | 0) + ',' + g + ',' + (30 + r() * 20 | 0) + ')'; x.lineWidth = op.pos ? 5.6 : 2.2;
          x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 + s * larg, y + 9 + f * 6); x.stroke();
          x.strokeStyle = 'rgba(190,240,120,.45)'; x.lineWidth = .8; x.beginPath(); x.moveTo(w / 2, y - .6); x.lineTo(w / 2 + s * larg * .9, y + 8 + f * 6); x.stroke();
        });
      }
      x.fillStyle = '#7e8a3a'; x.fillRect(w / 2 - 1.5, 0, 3, h);
    }, op.pos ? 'recorte' : false);
    // tecido do guarda-sol e plástico da espreguiçadeira: claros, a cor vem do vértice
    var TX_TECIDO = texCanvas(32, 32, function (x, w, h) {
      var r = rnd(5); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 120; i++) { x.fillStyle = 'rgba(0,0,0,' + (r() * .06) + ')'; x.fillRect(r() * w, r() * h, 2, 1); }
      x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, h - 3, w, 3);
    }, true);
    var TX_RIPAS = texCanvas(32, 32, function (x, w, h) {
      x.fillStyle = '#fbfbfb'; x.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 8) { x.fillStyle = 'rgba(80,100,120,.35)'; x.fillRect(0, y + 6, w, 2); }
    }, true);
    var TX_SOMBRA = texCanvas(32, 32, function (x, w, h) {
      var g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.7, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false);

    function palmeira(p) {                 // p: [x, y, z, altura, inclinação, direção]
      var x = p[0], y = p[1], z = p[2], alt = p[3] || 60, incl = p[4] == null ? .25 : p[4], rot = p[5] || 0, r = rnd(17 + Math.round(x * 7 + z * 3) & 1023);
      var longe = op.pos && Object.keys(op.tomadas || {}).every(function (k) { var o = op.tomadas[k].e; return Math.hypot(o[0] - x, o[2] - z) > 230; });   // no Aero 3D, as distantes têm menos gomos
      var tr = [], fo = [], seg = longe ? 4 : 9, lados = longe ? 5 : 7, r0 = alt * .022, topo = null, dirx = Math.sin(rot), dirz = Math.cos(rot);
      function eixo(f) { return [x + dirx * incl * alt * f * f, y + alt * f, z + dirz * incl * alt * f * f]; }
      for (var i = 0; i < seg; i++) {
        var f0 = i / seg, f1 = (i + 1) / seg, c0 = eixo(f0), c1 = eixo(f1), ra = r0 * (1.25 - f0 * .55), rb = r0 * (1.25 - f1 * .55);
        for (var k = 0; k < lados; k++) {
          var a0 = k / lados * Math.PI * 2, a1 = (k + 1) / lados * Math.PI * 2;
          quadL(tr, [c0[0] + Math.cos(a0) * ra, c0[1], c0[2] + Math.sin(a0) * ra], [c0[0] + Math.cos(a1) * ra, c0[1], c0[2] + Math.sin(a1) * ra],
            [c1[0] + Math.cos(a1) * rb, c1[1], c1[2] + Math.sin(a1) * rb], [c1[0] + Math.cos(a0) * rb, c1[1], c1[2] + Math.sin(a0) * rb],
            k / lados, (k + 1) / lados, f0 * alt / 14, f1 * alt / 14, [1, 1, 1], .45);
        }
        topo = c1;
      }
      var nf = op.pos ? 15 : 11;   // no Aero 3D, folhas mais finas e em maior número
      for (var j = 0; j < nf; j++) {          // folhas: tira em V (nervura alta, bordas caindo), arqueada para baixo
        var ang = j / nf * Math.PI * 2 + r() * .4, jovem = j % 4 === 3, len = alt * (jovem ? .3 : .48 + r() * .1), queda = jovem ? .05 : .5 + r() * .3, sobe = jovem ? .9 : .35;
        var dx = Math.cos(ang), dz = Math.sin(ang), px = -dz, pz = dx, st = longe ? 4 : 6, prev = null, larg = alt * (op.pos ? .075 : .11);
        for (var s = 0; s <= st; s++) {
          var f = s / st, w = larg * Math.sin(Math.PI * Math.min(1, f * (op.pos ? .95 : 1.1) + .04)) + (op.pos ? .05 : .3);
          var c = [topo[0] + dx * len * f, topo[1] + len * (sobe * f - queda * f * f), topo[2] + dz * len * f];
          var dobra = w * .45, e = [c[0] + px * w, c[1] - dobra, c[2] + pz * w], d = [c[0] - px * w, c[1] - dobra, c[2] - pz * w];
          if (prev) {
            var g = [.85, 1, .8];   // centro na nervura (u 0,5), bordas nos lados da textura (u 1 e 0)
            triL(fo, prev.c, c, e, [.5, prev.f], [.5, f], [1, f], g, .55); triL(fo, prev.c, e, prev.e, [.5, prev.f], [1, f], [1, prev.f], g, .55);
            triL(fo, prev.c, prev.d, d, [.5, prev.f], [0, prev.f], [0, f], g, .55); triL(fo, prev.c, d, c, [.5, prev.f], [0, f], [.5, f], g, .55);
          }
          prev = { c: c, e: e, d: d, f: f };
        }
      }
      for (var q = 0; q < 4; q++) {           // cocos: octaedros
        var ca = q / 4 * Math.PI * 2 + .3, cc = [topo[0] + Math.cos(ca) * r0 * 1.3, topo[1] - r0 * 1.2, topo[2] + Math.sin(ca) * r0 * 1.3], rr = r0 * 1.05, cor = [.5, .36, .14];
        var P = [[cc[0] + rr, cc[1], cc[2]], [cc[0], cc[1], cc[2] + rr], [cc[0] - rr, cc[1], cc[2]], [cc[0], cc[1], cc[2] - rr]], T = [cc[0], cc[1] + rr, cc[2]], B = [cc[0], cc[1] - rr * 1.2, cc[2]];
        for (var m = 0; m < 4; m++) { triL(tr, P[m], P[(m + 1) % 4], T, [.1, .1], [.2, .1], [.15, .2], cor, .4); triL(tr, P[(m + 1) % 4], P[m], B, [.1, .1], [.2, .1], [.15, .2], cor, .4); }
      }
      if (op.pos) { tr.forEach(function (v) { palT.push(v); }); fo.forEach(function (v) { palF.push(v); }); }   // no Aero 3D todas as palmeiras viram duas malhas só
      else {
        extras.push(malha(new Float32Array(tr), null, { tx: TX_TRONCO }));
        extras.push(malha(new Float32Array(fo), null, { tx: TX_FOLHA, vento: .45, freq: 1.4 }));
      }
      sombra(x + dirx * incl * alt * .6, y, z + dirz * incl * alt * .6, alt * .32);
    }
    function guardaSol(p) {                 // p: [x, y, z, altura, cores: 0 vermelho/branco/azul, 1 azul/branco]
      var x = p[0], y = p[1], z = p[2], alt = p[3] || 22, raio = alt * .62, n = 8, a = [], haste = [];
      var CORES = p[4] ? [[.15, .3, .9], [1, 1, 1]] : [[.9, .12, .1], [1, 1, 1], [.15, .3, .9], [1, 1, 1]];
      var topo = [x, y + alt, z];
      for (var k = 0; k < n; k++) {
        var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2, cor = CORES[k % CORES.length];
        var b0 = [x + Math.cos(a0) * raio, y + alt - alt * .24, z + Math.sin(a0) * raio], b1 = [x + Math.cos(a1) * raio, y + alt - alt * .24, z + Math.sin(a1) * raio];
        var mm = [x + Math.cos(am) * raio * .92, y + alt - alt * .2, z + Math.sin(am) * raio * .92];   // gomo levemente abaulado
        triL(a, topo, b0, mm, [.5, 0], [0, 1], [.5, .9], cor, .55); triL(a, topo, mm, b1, [.5, 0], [.5, .9], [1, 1], cor, .55);
        var s0 = [b0[0], b0[1] - alt * .07, b0[2]], s1 = [b1[0], b1[1] - alt * .07, b1[2]];   // babado
        quadL(a, b0, b1, s1, s0, 0, 1, 0, 1, cor, .5);
      }
      var rh = alt * .025;
      for (var q = 0; q < 4; q++) {
        var h0 = q / 4 * Math.PI * 2, h1 = (q + 1) / 4 * Math.PI * 2;
        quadL(haste, [x + Math.cos(h0) * rh, y, z + Math.sin(h0) * rh], [x + Math.cos(h1) * rh, y, z + Math.sin(h1) * rh], [x + Math.cos(h1) * rh, y + alt, z + Math.sin(h1) * rh], [x + Math.cos(h0) * rh, y + alt, z + Math.sin(h0) * rh], 0, 1, 0, 1, [.75, .75, .78], .5);
      }
      extras.push(malha(new Float32Array(a), null, { tx: TX_TECIDO, cor: {} }));
      extras.push(malha(new Float32Array(haste), null, { tx: TX_TECIDO }));
      sombra(x, y, z, raio * 1.1);
    }
    function caixa(a, c, sx, sy, sz, rx, cor) {   // caixa girada em X (rx) e posicionada em c
      var cs = Math.cos(rx), sn = Math.sin(rx);
      function P(i, j, k) { var yy = j * sy, zz = k * sz; return [c[0] + i * sx, c[1] + yy * cs - zz * sn, c[2] + yy * sn + zz * cs]; }
      var f = [[[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]], [[-1, -1, 1], [-1, 1, 1], [1, 1, 1], [1, -1, 1]], [[1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, -1]], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], [[1, -1, 1], [1, 1, 1], [1, 1, -1], [1, -1, -1]]];
      f.forEach(function (q) { quadL(a, P.apply(null, q[0]), P.apply(null, q[1]), P.apply(null, q[2]), P.apply(null, q[3]), 0, 1, 0, Math.max(1, sz / 4), cor, .5); });
    }
    function espreguicadeira(p) {           // p: [x, y, z, direção]: assento + encosto inclinado + pés
      var x = p[0], y = p[1], z = p[2], rot = p[3] || 0, a = [], cs = Math.cos(rot), sn = Math.sin(rot), w = [1, 1, 1];
      var loc = []; caixa(loc, [0, 3, 0], 3, .35, 8, 0, w); caixa(loc, [0, 6.2, -10], 3, .35, 4.2, -.85, w);
      [[-2.6, -6.5], [2.6, -6.5], [-2.6, 6.5], [2.6, 6.5]].forEach(function (pe) { caixa(loc, [pe[0], 1.4, pe[1]], .35, 1.4, .35, 0, [.85, .85, .88]); });
      for (var i = 0; i < loc.length; i += 8) {   // gira em Y e leva para o lugar
        var lx = loc[i], lz = loc[i + 2]; loc[i] = x + lx * cs + lz * sn; loc[i + 1] += y; loc[i + 2] = z - lx * sn + lz * cs;
      }
      extras.push(malha(new Float32Array(loc), null, { tx: TX_RIPAS }));
      sombra(x, y, z - 2 * cs, 9);
    }
    var sombras = [];
    function sombra(x, y, z, r) {
      var a = [], c = [1, 1, 1];
      if (op.chaoSombra) {   // retalho 6x6 colado no chão (a sombra plana era cortada pelo morro)
        var N = 6, pt = function (i, j) { var u = i / N, v = j / N, px = x + (u * 2 - 1) * r, pz = z + (v * 2 - 1) * r * .8; return [[px, op.chaoSombra(px, pz) + .3, pz], [u, v]]; };
        for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j), pt(i + 1, j + 1), pt(i, j + 1)].forEach(function (q) { push(a, q[0], q[1], c); });
        sombras.push(a); return;
      }
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { push(a, [x + q[0] * r, y + .35, z + q[1] * r * .8], [(q[0] + 1) / 2, (q[1] + 1) / 2], c); }); sombras.push(a); }
    function anel(R, r, prata) {             // toro dourado (ou prateado) com brilho assado; gira inteiro
      var a = [], N = 20, M = 8;
      function pt(i, j) {
        var u = i / N * Math.PI * 2, v = j / M * Math.PI * 2, nx = Math.cos(u) * Math.cos(v), ny = Math.sin(u) * Math.cos(v), nz = Math.sin(v);
        var l = Math.max(0, nx * .25 + ny * .75 + nz * .6), sp = Math.pow(l, 10) * .9;
        return { p: [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)], c: prata ? [.5 + .3 * l + sp, .56 + .32 * l + sp, .66 + .34 * l + sp] : [.6 + .4 * l + sp, .45 + .38 * l + sp, .05 + .08 * l + sp * .7] };
      }
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) {
        var A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1);
        push(a, A.p, [0, 0], A.c); push(a, B.p, [0, 0], B.c); push(a, C.p, [0, 0], C.c); push(a, A.p, [0, 0], A.c); push(a, C.p, [0, 0], C.c); push(a, D.p, [0, 0], D.c);
      }
      return new Float32Array(a);
    }
    // ---- céu que acompanha a hora do dia ----
    function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
    // hora, topo, meio, horizonte, nuvens, névoa, luz da cena, noite (0 dia .. 1 noite)
    var NOITE = ['#020615', '#071440', '#16306a', '#3a4878', [.05, .08, .18], [.3, .36, .6], 1];
    var DIA = ['#0a1e86', '#1236b4', '#9ccaf5', '#ffffff', [.62, .8, .98], [1, 1, 1], 0];
    var FASES = [[0].concat(NOITE), [5.2].concat(NOITE),
      [6.4, '#26357f', '#b06d96', '#ffb07a', '#ffd6c0', [.86, .64, .58], [.86, .74, .7], .25],
      [8].concat(DIA), [16].concat(DIA),
      [17.4, '#17349a', '#5f74cc', '#ffd58f', '#fff1d8', [.95, .82, .62], [1.04, .9, .74], 0],
      [18.4, '#2a2270', '#a8487e', '#ff8a3c', '#ffb990', [.92, .52, .42], [.88, .64, .58], .35],
      [19.4].concat(NOITE), [24].concat(NOITE)];
    // céu de dia próprio do cenário (no Aero: azul-ciano limpo, estilo Vista)
    if (op.ceuNoite) FASES.forEach(function (f) { if (f[7] === 1) { for (var k = 0; k < 4; k++) f[k + 1] = op.ceuNoite[k]; if (op.ceuNoite[4]) { f[5] = op.ceuNoite[4]; f[6] = op.ceuNoite[5]; } } });
    if (op.ceuDia) FASES.forEach(function (f) { if (f[0] === 8 || f[0] === 16) for (var k = 0; k < 4; k++) f[k + 1] = op.ceuDia[k]; });
    function lerp(a, b, f) { return a.map(function (v, i) { return v + (b[i] - v) * f; }); }
    function fase(h) {
      for (var i = 0; i < FASES.length - 1; i++) if (h >= FASES[i][0] && h <= FASES[i + 1][0]) {
        var A = FASES[i], B = FASES[i + 1], f = (h - A[0]) / ((B[0] - A[0]) || 1); f = f * f * (3 - 2 * f);
        return { topo: lerp(hex(A[1]), hex(B[1]), f), meio: lerp(hex(A[2]), hex(B[2]), f), hor: lerp(hex(A[3]), hex(B[3]), f), nuvem: lerp(hex(A[4]), hex(B[4]), f),
          nevoa: lerp(A[5], B[5], f), luz: lerp(A[6], B[6], f), noite: A[7] + (B[7] - A[7]) * f };
      }
      return fase(0);
    }
    function css(c, a) { return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + (a == null ? 1 : a) + ')'; }
    function ceu(raio) {                     // cúpula; as nuvens e as estrelas vêm da textura
      var a = [], N = 24, M = 8;
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) {
        var q = function (ii, jj) { var u = ii / N * Math.PI * 2, v = jj / M * Math.PI / 2 * 1.05 - .05; return [[Math.cos(u) * Math.cos(v) * raio, Math.sin(v) * raio, Math.sin(u) * Math.cos(v) * raio], [ii / N * 3, jj / M]]; };
        var A = q(i, j), B = q(i + 1, j), C = q(i + 1, j + 1), D = q(i, j + 1), w = [1, 1, 1];
        push(a, A[0], A[1], w); push(a, B[0], B[1], w); push(a, C[0], C[1], w); push(a, A[0], A[1], w); push(a, C[0], C[1], w); push(a, D[0], D[1], w);
      }
      return new Float32Array(a);
    }
    function texCeu(F) {                     // degradê da fase, nuvens em faixas na cor da hora e estrelas à noite
      return texCanvas(512, 256, function (x, w, h) {
        var g = x.createLinearGradient(0, h, 0, 0);
        g.addColorStop(0, css(F.hor)); g.addColorStop(.16, css(lerp(F.hor, F.meio, .7))); g.addColorStop(.45, css(F.meio)); g.addColorStop(1, css(F.topo));
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        var r = rnd(7);
        if (F.noite > .05 && !op.galaxia) for (var e = 0; e < 260; e++) { var sy = r() * h * .9, br = r(); x.fillStyle = 'rgba(255,255,240,' + (F.noite * (.3 + br * .7) * (sy / h)).toFixed(3) + ')'; x.fillRect(r() * w, h - sy, br > .92 ? 2 : 1, br > .92 ? 2 : 1); }
        r = rnd(7);
        function tufo(cx, cy, s, al) {
          for (var k = 0; k < 9; k++) {
            var rx = cx + (r() - .5) * s * 3, ry = cy + (r() - .5) * s * .35, rr = s * (.35 + r() * .5);
            for (var wx = -w; wx <= w; wx += w) {
              x.save(); x.translate(rx + wx, ry); x.rotate(-.18); x.scale(2.4, .42);
              var rg = x.createRadialGradient(0, 0, 0, 0, 0, rr); rg.addColorStop(0, css(F.nuvem, al)); rg.addColorStop(.6, css(lerp(F.nuvem, F.meio, .15), al * .55)); rg.addColorStop(1, css(F.nuvem, 0));
              x.fillStyle = rg; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); x.restore();
            }
          }
        }
        var al = .85 - F.noite * (op.galaxia ? .77 : .6);   // com a galáxia, nuvens quase transparentes para não tapá-la
        if (op.ceuFofo) {                    // cúmulos fofos: topo branco e base azulada, concentrados perto do horizonte
          for (var i2 = 0; i2 < 34; i2++) {
            var cx = r() * w, cy = h - (8 + Math.pow(r(), 1.5) * h * .55), s = 10 + r() * 16;
            for (var wx2 = -w; wx2 <= w; wx2 += w) for (var k2 = 0; k2 < 7; k2++) {
              var px = cx + wx2 + (r() - .5) * s * 2.6, py = cy - Math.abs(r() - .5) * s * 1.1, rr = s * (.45 + r() * .4);
              var g2 = x.createRadialGradient(px - rr * .2, py - rr * .35, rr * .1, px, py, rr);
              g2.addColorStop(0, css(F.nuvem, al)); g2.addColorStop(.7, css(lerp(F.nuvem, F.meio, .25), al * .9)); g2.addColorStop(1, css(F.nuvem, 0));
              x.fillStyle = g2; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill();
            }
          }
        } else for (var i = 0; i < 90; i++) tufo(r() * w, h - Math.pow(r(), 1.2) * h * .9, 8 + r() * 24, al);
      }, true);
    }
    // sprites: disco do sol com halo, lua, brilho de lente, reflexo cintilante e luz de lâmpada
    var TX_SOL = texCanvas(64, 64, function (x, w, h) {
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.16, 'rgba(255,255,240,1)'); g.addColorStop(.24, 'rgba(255,240,200,.55)'); g.addColorStop(.6, 'rgba(255,220,160,.12)'); g.addColorStop(1, 'rgba(255,200,140,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false);
    var TX_LUA = texCanvas(64, 64, function (x, w, h) {
      var g = x.createRadialGradient(32, 32, 10, 32, 32, 32); g.addColorStop(0, 'rgba(200,215,255,.35)'); g.addColorStop(1, 'rgba(200,215,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#eef2ff'; x.beginPath(); x.arc(32, 32, 11, 0, 7); x.fill();
      x.fillStyle = 'rgba(150,160,190,.5)'; [[28, 29, 3], [36, 35, 2.4], [33, 26, 1.6], [27, 37, 1.8]].forEach(function (c) { x.beginPath(); x.arc(c[0], c[1], c[2], 0, 7); x.fill(); });
    }, false);
    var TX_DISCO = texCanvas(32, 32, function (x, w, h) { var g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    var TX_ARO = texCanvas(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 18, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(255,255,255,.5)'); g.addColorStop(.8, 'rgba(255,255,255,.15)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    var TX_BRILHO = texCanvas(64, 128, function (x, w, h) {
      var r = rnd(9); x.clearRect(0, 0, w, h);
      for (var i = 0; i < 140; i++) { var px = w / 2 + (r() - .5) * w * Math.pow(r(), .5), py = r() * h, a = r(); x.fillStyle = 'rgba(255,255,255,' + (a * .9).toFixed(2) + ')'; x.fillRect(px, py, 2 + r() * 6, 1 + r() * 1.5); }
      var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.25, 'rgba(0,0,0,0)'); g.addColorStop(.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, true);
    var TX_ARCO = op.arcoIris ? texCanvas(256, 128, function (x, w, h) {
      var cores = ['#ff3030', '#ff9a20', '#fff040', '#40e060', '#30a0ff', '#6040ff', '#b040ff'];
      x.lineWidth = 3.2; cores.forEach(function (c, i) { x.strokeStyle = c; x.globalAlpha = .9; x.beginPath(); x.arc(w / 2, h, h - 8 - i * 3.2, Math.PI, 0); x.stroke(); });
      x.globalCompositeOperation = 'destination-out'; var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false) : null;
    var TX_FACHO = texCanvas(64, 32, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,250,210,.8)'); g.addColorStop(1, 'rgba(255,250,210,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      var v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = v; x.fillRect(0, 0, w, h);
    }, false);

    // ---- câmera: enquadramento por aba, transição suave, balanço e parallax do mouse ----
    var cam = op.cam || { e: [150, 40, 350], c: [600, 30, 100] };
    var aneisAte = op.aneisAte, tomadas = op.tomadas || {}, camDe = { e: cam.e.slice(), c: cam.c.slice() }, camPara = camDe, camT0 = -1e9, camAgora = camDe, camArco = 0, camDur = 2.2, camForca = 0, escala = 1;
    // a câmera não atravessa o relevo: o voo entre abas sobe em arco o bastante para passar por cima dos morros,
    // e em todo quadro o olho fica pelo menos FOLGA acima do chão (balanço e mouse incluídos)
    var FOLGA = 4;
    function chao(x, z) { return mundo && mundo.altura ? (mundo.piso || mundo.altura)(x, z) : -1e9; }
    var AGUA = op.nivelAgua != null ? op.nivelAgua + 1.5 - FOLGA : -1e9;   // sobre um lago o chão é o fundo: a câmera também não mergulha
    // o chão "em volta" do olho: embaixo, à frente (para onde olha) e dos lados; numa encosta, o morro logo à frente
    // é o que entraria na tela, não o ponto exatamente embaixo
    function chaoPerto(x, z, fx, fz) {
      var h = chao(x, z), l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      [[6, 0], [12, 0], [3, 5], [3, -5]].forEach(function (d) { h = Math.max(h, chao(x + fx * d[0] - fz * d[1], z + fz * d[0] + fx * d[1]) - d[0] * .25); });
      return h;
    }
    // enquadramento já apoiado no chão: se o olho ficaria enterrado ou submerso, sobe olho e alvo juntos
    function assenta(p) {
      var y = Math.max(chaoPerto(p.e[0], p.e[2], p.c[0] - p.e[0], p.c[2] - p.e[2]), AGUA) + FOLGA, d = Math.max(0, y - p.e[1]);
      return { e: [p.e[0], p.e[1] + d, p.e[2]], c: [p.c[0], p.c[1] + d, p.c[2]] };
    }
    // só o miolo do trajeto conta: perto das pontas o seno é quase zero e a divisão jogaria a câmera lá no alto
    // (ali quem segura é o piso, conferido a cada quadro)
    function arcoVoo(a, b) {
      var lift = 0;
      if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 1) return 0;
      for (var f = .15; f <= .851; f += .025) {
        var q = lerp(a, b, f), falta = Math.max(chaoPerto(q[0], q[2], b[0] - a[0], b[2] - a[2]), AGUA) + FOLGA + 2 - q[1];
        if (falta > 0) lift = Math.max(lift, falta / Math.sin(Math.PI * f));
      }
      return lift;
    }
    // direção do olhar em ângulos: interpolar o ponto olhado em linha reta podia passar por cima do próprio olho e
    // a câmera dava um giro brusco no meio do caminho
    function olhar(p) { var x = p.c[0] - p.e[0], y = p.c[1] - p.e[1], z = p.c[2] - p.e[2], h = Math.hypot(x, z); return [Math.atan2(x, z), Math.atan2(y, h), Math.hypot(h, y)]; }
    function entre(a, b, f) {
      var e = lerp(a.e, b.e, f), u = olhar(a), v = olhar(b), g = v[0] - u[0];
      g = Math.atan2(Math.sin(g), Math.cos(g));   // pelo lado mais curto
      var an = u[0] + g * f, in_ = u[1] + (v[1] - u[1]) * f, d = u[2] + (v[2] - u[2]) * f, h = Math.cos(in_) * d;
      return { e: e, c: [e[0] + Math.sin(an) * h, e[1] + Math.sin(in_) * d, e[2] + Math.cos(an) * h] };
    }
    var mouse = [0, 0], mouseS = [0, 0], tomadaAtual = null;
    // seco: vai direto, sem voo (animação parada)
    function tomada(nome, seco) {
      var t = tomadas[nome]; if (!t || (nome === tomadaAtual && !seco)) return;
      tomadaAtual = nome; camPara = assenta(t);
      camDe = seco ? camPara : { e: camAgora.e.slice(), c: camAgora.c.slice() };
      camT0 = seco ? -1e9 : performance.now() / 1000; camArco = seco ? 0 : arcoVoo(camDe.e, camPara.e);
      if (!seco) {   // voo que gira muito dura mais, para não dar tontura; a força do desfoque vem do tamanho do voo
        var g = olhar(camPara)[0] - olhar(camDe)[0], gr = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) * 180 / Math.PI, dist = Math.hypot(camPara.e[0] - camDe.e[0], camPara.e[2] - camDe.e[2]);
        camDur = Math.max(2.2, Math.min(3.4, 1.5 * gr / 50, 2.2 + dist / 300)); camForca = Math.min(1, Math.max(gr / 40, dist / 150));
      }
    }
    var hdir = (function () { var d = [cam.c[0] - cam.e[0], cam.c[2] - cam.e[2]], l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l]; })();
    // sol e lua um pouco à esquerda do enquadramento principal, para o brilho de lente e o reflexo aparecerem
    var astroXZ = (function () { var esq = [hdir[1], -hdir[0]], v = [hdir[0] + esq[0] * .75, hdir[1] + esq[1] * .75], l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; })();

    // ---- cena ----
    var tint = [1, 1, 1];
    var horaFixa = op.hora, F = null, horaTex = -99, ceuTx = null, mapaHora = null, tom = null;
    function hsv(h) { var k = function (n) { var x = (n + h * 6) % 6; return 1 - Math.max(0, Math.min(1, Math.min(x, 4 - x))); }; return [k(5), k(3), k(1)]; }
    // céu na cor do tema, como num entardecer: forte no horizonte e nas nuvens, quase nada no alto. O brilho não muda
    var CEU_Q = [.12, .24, .5, .34];
    function corCeu(noite) { return tom.ceu ? lerp(tom.cor, tom.ceu, .15 + .6 * noite) : tom.cor; }   // à noite, mais viva
    function tingeLuz(c, cor, q, brilho) { var M = Math.max(c[0], c[1], c[2]); return c.map(function (v, i) { return Math.min(1, (v * (1 - q) + q * M * (.2 + .8 * cor[i])) * (brilho || 1)); }); }
    function tingeFase(F0) {
      if (!tom || tom.ciclo) return F0;
      var o = {}; for (var k in F0) o[k] = F0[k];
var Q = CEU_Q; ['topo', 'meio', 'hor', 'nuvem'].forEach(function (c, n) { o[c] = tingeLuz(F0[c], corCeu(F0.noite), Q[n], tom.brilho); });
      return o;
    }
    var ceuL = malha(ceu(4000), null, { ceu: 1 }), galaxia = null;
    // galáxia e estrelas somadas ao céu (op.galaxia, 22g); m = câmera sem a posição. Montada quando anoitece
    function pintaGalaxia(m, t, noite) {
      if (!op.galaxia || noite < .05) return;
      galaxia = galaxia || op.galaxia({ malha: malha, texCanvas: texCanvas, push: push, rnd: rnd });
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      galaxia.forEach(function (g) { desenha(g.l, g.m ? mul(m, g.m(t)) : m, t, null, [1, 1, 1, g.k(t) * noite], g.tx); });
      gl.disable(gl.BLEND);
    }
    var extras = [], moveis = [], dinamicos = [], cardumes = [], bichos = [], palT = [], palF = [], luzes = [], fachos = [];
    var anelL = op.orbe ? malha(op.orbe(), null, { cor: { alvo: 1 } }) : malha(anel(3.8, .85), null), anelPos = op.anel || [cam.c[0] * .2 + cam.e[0] * .8, cam.e[1] - 2, cam.c[2] * .2 + cam.e[2] * .8];
    (op.palmeiras || []).forEach(palmeira);
    (op.guardasois || []).forEach(guardaSol);
    (op.cadeiras || []).forEach(espreguicadeira);
    sombra(anelPos[0], anelPos[1] - (op.anelAlt || 8), anelPos[2], 4);
    var mundo = null;
    // cenário autoral: um gerador (22e) monta terreno, água, prédios e bichos aqui mesmo, sem baixar nada
    if (op.gerar) mundo = op.gerar({ malha: malha, atualiza: atualiza, texCanvas: texCanvas, triL: triL, quadL: quadL, push: push, rnd: rnd, tint: tint, lotes: lotes, extras: extras,
      palmeira: palmeira, guardaSol: guardaSol, espreguicadeira: espreguicadeira, sombra: sombra, caixa: caixa, modelo: modelo, gl: gl, op: op,
      cardume: function (fn) { cardumes.push(fn); }, peixe: function (o, PV, forca, puxa) { peixe(o, PV, forca, puxa); },   // fn(t) devolve os peixes do quadro
      malhaViva: malhaViva, ve: ve, vivos: function (l, fn) { bichos.push({ l: l, fn: fn }); }, desenhaVivos: function (l, lista, PV, modo) { desenhaVivos(l, lista, PV, modo); },   // fn(t, noite) devolve os bichos do quadro; ve(x, y, z, raio) diz se aparece
      movel: function (l, fn) { moveis.push({ l: l, fn: fn }); },
      dinamico: function (fn, extra) { var l = malha(new Float32Array(8), null, Object.assign({ dinamica: 1 }, extra || {})); dinamicos.push({ l: l, fn: fn }); return l; },
      luz: function (p, cor, tam) { luzes.push({ p: p, cor: cor || [1, .85, .5], tam: tam || 6 }); },
      farol: function (p, alcance) { fachos.push({ p: p, r: alcance || 420 }); } }) || null;
    if (palT.length) { extras.push(malha(new Float32Array(palT), null, { tx: TX_TRONCO })); extras.push(malha(new Float32Array(palF), null, { tx: TX_FOLHA, vento: .45, freq: 1.4 })); palT = palF = null; }
    // alturas relativas ao chão: a câmera e os enquadramentos ficam a tantas unidades acima do relevo gerado
    if (op.relativo && mundo && mundo.altura) {
      var sobe = function (v) { return [v[0], v[1] + mundo.altura(v[0], v[2]), v[2]]; };
      // em cópias: 'op' é reaproveitado quando o cenário é montado de novo, e somar o relevo nele outra vez subia tudo
      var tomadas0 = tomadas; tomadas = {};
      Object.keys(tomadas0).forEach(function (k) { tomadas[k] = { e: sobe(tomadas0[k].e), c: sobe(tomadas0[k].c) }; });
      cam = { e: sobe(cam.e), c: sobe(cam.c) }; camDe = camPara = camAgora = { e: cam.e.slice(), c: cam.c.slice() };
      anelPos = sobe(anelPos); if (aneisAte) aneisAte = sobe(aneisAte);
    }
    var sombraL = sombras.length ? malha(new Float32Array([].concat.apply([], sombras)), null, { tx: TX_SOMBRA, a: 'b' }) : null;
    var spriteL = malha(new Float32Array(8), null, { dinamica: 1 });   // reaproveitado para sol, lua, reflexo, brilhos e lente

    // anel: reage às batidas (gira rápido e pula, com faíscas) e ganha companheiros conforme o banco de horas
    var anelGiro = 0, anelPulo = 0, faiscas = [], aneisExtra = 0, aneisAlvo = 0;
    function evento(tipo) {
      var n = tipo === 'jornada' ? 26 : 12; anelGiro += tipo === 'jornada' ? 40 : 22; anelPulo = 1;
      var t = performance.now() / 1000;
      for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; faiscas.push({ t0: t, a: a, v: 8 + Math.random() * 10, s: tipo === 'jornada' ? 1.6 : 1 }); }
    }
    // horas trabalhadas hoje: um anel dourado (no Aero 3D, um losango) por hora cheia, espalhados pelo mapa inteiro: três
    // lugares na vista de cada aba. Cada lugar é [aba, x e y na tela dela (-1 a 1), distância], para aparecer inteiro em
    // qualquer formato de tela; se houver morro no caminho, sobe até aparecer. Quanto mais longe, maior, para não sumir
    var LUGARES = [
      ['hoje', -.86, .1, 110], ['hoje', .86, -.05, 150], ['hoje', .22, .8, 190],
      ['banco', -.85, .3, 120], ['banco', .86, .12, 90], ['banco', -.52, .8, 200],
      ['calendario', -.84, -.1, 100], ['calendario', -.3, -.45, 75], ['calendario', -.3, .8, 230],
      ['espelho', -.86, -.2, 80], ['espelho', .84, .4, 130], ['espelho', -.45, .8, 170]
    ];
    // losango de cantos macios, como bala de gel: octaedro arredondado, com a normal de cada ponto (posição + normal)
    function losango() {
      var a = [], N = 14, E = 1.22, X = 3.7, Y = 6.4;
      function pt(d) {
        var q = d.map(Math.abs), r = Math.pow(Math.pow(q[0], E) + Math.pow(q[1], E) + Math.pow(q[2], E), -1 / E), v = d.map(function (c) { return c * r; });
        var n = v.map(function (c, i) { return (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), E - 1) / (i === 1 ? Y : X) * (Math.abs(c) < 1e-6 ? 0 : 1); }), l = Math.hypot(n[0], n[1], n[2]);
        return [v[0] * X, v[1] * Y, v[2] * X, n[0] / l, n[1] / l, n[2] / l];
      }
      [1, -1].forEach(function (sx) { [1, -1].forEach(function (sy) { [1, -1].forEach(function (sz) {
        function g(i, j) { return pt([sx * i / N, sy * j / N, sz * (N - i - j) / N]); }
        function tri(p, q, r) { if (sx * sy * sz > 0) a.push.apply(a, p.concat(q, r)); else a.push.apply(a, p.concat(r, q)); }
        for (var i = 0; i < N; i++) for (var j = 0; i + j < N; j++) { tri(g(i, j), g(i + 1, j), g(i, j + 1)); if (i + j < N - 1) tri(g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)); }
      }); }); });
      return new Float32Array(a);
    }
    var gel = op.orbe ? (function () {
      var pG = prep.pG, l = {}, b = gl.createBuffer(), v = losango();
      ['m', 'mm', 'olho', 'luz', 'sol', 'dentro', 'gc'].forEach(function (n) { l[n] = gl.getUniformLocation(pG, n); }); l.p = gl.getAttribLocation(pG, 'p'); l.n = gl.getAttribLocation(pG, 'n');
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      // lista = [{ M, d }]: do mais longe para o mais perto. A frente grava profundidade, para o desfoque do longe não borrar o gel
      return function (lista, PV, e, luz, sol) {
        gl.useProgram(pG); gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(l.p); gl.vertexAttribPointer(l.p, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(l.n); gl.vertexAttribPointer(l.n, 3, gl.FLOAT, false, 24, 12);
        gl.uniform3fv(l.olho, e); gl.uniform3fv(l.luz, luz.map(function (c) { return .35 + .65 * Math.min(1.1, c); })); gl.uniform3fv(l.sol, sol);
        gl.enable(gl.CULL_FACE);
        lista.sort(function (x, y) { return y.d - x.d; }).forEach(function (o) {
          var gc = tintas ? tintas.ciclo ? hsv((o.M[12] * .0052 + o.M[14] * .0037 + 20) % 1) : tintas.a : BRANCO; gl.uniform4f(l.gc, gc[0], gc[1], gc[2], tintas ? 1 : 0);
          gl.uniformMatrix4fv(l.m, false, mul(PV, o.M)); gl.uniformMatrix4fv(l.mm, false, o.M);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(l.dentro, 1); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, v.length / 6);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(l.dentro, 0); gl.cullFace(gl.BACK); gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, v.length / 6); gl.depthMask(false);
        });
        gl.disable(gl.CULL_FACE); gl.useProgram(pr);
      };
    })() : null;
    var horaL = op.orbe ? null : malha(anel(3.8, .85), null, { ue: .35 }), saldoL = op.orbe ? anelL : malha(anel(3.8, .85, true), null);
    var horasN = 0, horasP = LUGARES.map(function (l, i) {
      var h = assenta(tomadas[l[0]] || cam), u = olhar(h), tg = Math.tan((op.fov || 55) * Math.PI / 360), asp = Math.min(2, cv.width / cv.height || 1.6);
      var d = l[3] * (op.orbe ? .8 : 1), sx = l[1] * tg * asp * d, sy = l[2] * tg * d, sa = Math.sin(u[0]), ca = Math.cos(u[0]), sp = Math.sin(u[1]), cp = Math.cos(u[1]);
      var f = cp * d - sp * sy, p = [h.e[0] + sa * f - ca * sx, h.e[1] + sp * d + cp * sy, h.e[2] + ca * f + sa * sx], esc = .6 + d / 110, sobe = Math.max(chao(p[0], p[2]), op.nivelAgua || 0) + esc * 6.5 - p[1];
      for (var k = 1; k < 12; k++) { var g = k / 12, q = lerp(h.e, p, g), falta = chao(q[0], q[2]) + 3 - q[1]; if (falta > 0) sobe = Math.max(sobe, falta / g + esc * 4); }
      if (sobe > 0) p[1] += sobe;
      return { p: p, s: esc, v: 0, t0: 0, id: i };
    });
    // a ordem em que surgem é sorteada pela data: muda a cada dia, mas é a mesma se a página for recarregada
    function sorteiaHoras() {
      var d = new Date(), r = rnd(((d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 7919) % 233280), i;
      for (i = 0; i < 5; i++) r();
      horasP.sort(function (a, b) { return a.id - b.id; });
      for (i = horasP.length - 1; i > 0; i--) { var k = Math.floor(r() * (i + 1)), x = horasP[i]; horasP[i] = horasP[k]; horasP[k] = x; }
    }
    // seco: sem animação (movimento reduzido), já aparecem no lugar
    function horas(n, seco) {
      n = Math.max(0, Math.min(LUGARES.length, Math.floor(n || 0))); if (n === horasN && (!seco || horasP.every(function (h, i) { return h.v === (i < n ? 1 : 0); }))) return false;
      var t = performance.now() / 1000;
      if (!horasN && n) sorteiaHoras();   // primeira hora do dia
      for (var i = horasN; i < n; i++) horasP[i].t0 = t + (i - horasN) * .18;   // vários de uma vez entram em fila
      horasN = n; if (seco) horasP.forEach(function (h, i) { h.v = i < n ? 1 : 0; h.t0 = 0; });
      return true;
    }
    function saldo(min) { aneisAlvo = Math.max(0, Math.min(10, Math.floor((min || 0) / 60))); }

    var pronto = false;
    function carrega() {
      if (op.gerar) { pronto = true; return Promise.resolve(); }
      return fetch(base + 'praia/cena.json').then(function (r) { if (!r.ok) throw new Error('sem cena'); return r.json(); }).then(function (meta) {
        return fetch(base + 'praia/cena.bin').then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
          meta.lotes.forEach(function (l) {
            // só os triângulos perto da câmera (o resto da fase fica longe e flutuando no horizonte)
            var src = new Float32Array(buf, l.off, l.n * 5), arr = new Float32Array(l.n * 8), n = 0, R2 = Math.pow(op.raio || 1600, 2);
            for (var tr = 0; tr < l.n / 3; tr++) {
              var o = tr * 15, mx = (src[o] + src[o + 5] + src[o + 10]) / 3 - cam.e[0], mz = (src[o + 2] + src[o + 7] + src[o + 12]) / 3 - cam.e[2];
              if (mx * mx + mz * mz > R2 || (src[o + 1] + src[o + 6] + src[o + 11]) / 3 > cam.e[1] + (op.teto || 260)) continue;
              for (var v = 0; v < 3; v++) { arr.set(src.subarray(o + v * 5, o + v * 5 + 5), n * 8); arr[n * 8 + 5] = 1; arr[n * 8 + 6] = 1; arr[n * 8 + 7] = 1; n++; }
            }
            if (!n || !l.tex) return; arr = arr.subarray(0, n * 8);   // sem textura: paredes invisíveis de colisão
            var agua = /los_wt|m128_sand0|m128_wave|m128_cos019|sea3_(8|9|10)/.test(l.tex) ? 1 : 0;
            lotes.push(malha(arr, textura(base + 'emerald/' + l.tex), { a: l.a, agua: agua }));
          });
          // mar aberto: o modelo só tem a água em volta das ilhas; um plano grande e ladrilhado fecha o horizonte
          var mY = op.mar != null ? op.mar : -10, S = 9000, k = S / 90, cx = cam.e[0], cz = cam.e[2], mar = [];
          [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { push(mar, [cx + q[0] * S, mY, cz + q[1] * S], [q[0] * k, q[1] * k], [.9, .95, 1]); });
          lotes.unshift(malha(new Float32Array(mar), textura(base + 'emerald/los_wt00.png'), { agua: 1 }));
          lotes.sort(function (a, b) { return (a.a === 'b') - (b.a === 'b'); });
          pronto = true;
        });
      });
    }
    var ok = carrega().catch(function (e) { if (op.onErro) op.onErro(e); });

    // ---- desenho ----
    var BRANCO = [1, 1, 1, 1];
    // o que troca de cor em cada malha (l.cor): { de: quais matizes, f: força, piso: quanto o branco também pinta, alvo: 1
    // ou 2 (só a primeira ou a segunda cor), agua: força própria da água, ganho: clareia, fixo: fica de fora do colorido }. tintas: as cores do tema (nada = cores originais)
    var tintas = null, tintaU = new Map(), tintaN = 0, MATIZ = { tudo: [0, 0, -2, 0], coral: [.996, -.087, .82, 0], rosado: [.906, -.423, .55, 0], anil: [-.985, -.17, .6, 0], menosVerde: [-.34, .94, .7, 1] };
    function poeTinta(u, c) {
      var ch = tintas && c && !(c.fixo && tintas.ciclo) ? c : null, ja = tintaU.get(u); if (ja && ja.c === ch && ja.n === tintaN) return;
      tintaU.set(u, { c: ch, n: tintaN });
      if (!ch) { gl.uniform4fv(u.uc, [1, 1, 1, 0]); return; }
      var m = MATIZ[ch.de || 'tudo'], a = ch.agua ? tintas.agua : tintas.a, f = ch.agua ? tintas.fAgua * ch.agua : (ch.f == null ? 1 : ch.f);
      gl.uniform4fv(u.uc, [a[0], a[1], a[2], f]); gl.uniform4fv(u.ud, tintas.b.concat(tintas.ciclo && !ch.agua ? 3 + (ch.fase || 0) : ch.agua ? 1 : ch.alvo || 0)); gl.uniform4fv(u.uh, [m[0], m[1], m[2], ch.piso || 0]); gl.uniform1f(u.ui, m[3]); gl.uniform1f(u.ug, ch.ganho || 1);
    }
    // peixes: o corpo é dobrado no shader ao longo de uma espinha de 9 pontos calculada aqui fora. o = { l: malha, Q, D, T:
    // pontos, lados e direções da espinha (27 números cada), L: comprimento, ph: fase do nado, M: matriz ou nada }
    var peleU = null, peleQ = null;   // peleQ: o que muda por quadro (olho, luz, névoa)
    function peixe(o, PV, forca, puxa) {
      var p = prep.pP, Mo = o.M || IDENT;
      if (!ve(Mo[0] * o.Q[12] + Mo[12], Mo[5] * o.Q[13] + Mo[13], Mo[10] * o.Q[14] + Mo[14], o.L * Mo[0])) return;   // fora da tela (M só move e escala)
      gl.useProgram(p);
      if (!peleU) { peleU = {}; ['m', 'mm', 'olho', 'olho2', 'luz', 'sol', 'nc', 'nf', 'forca', 'nado', 'Q', 'D', 'T'].forEach(function (n) { peleU[n] = gl.getUniformLocation(p, n); }); ['p', 't', 'c'].forEach(function (n) { peleU['a' + n] = gl.getAttribLocation(p, n); }); }
      var u = peleU, q = peleQ; gl.bindBuffer(gl.ARRAY_BUFFER, o.l.buf);
      [['ap', 3, 0], ['at', 2, 12], ['ac', 3, 20]].forEach(function (a) { gl.enableVertexAttribArray(u[a[0]]); gl.vertexAttribPointer(u[a[0]], a[1], gl.FLOAT, false, 32, a[2]); });
      gl.uniformMatrix4fv(u.m, false, PV); gl.uniformMatrix4fv(u.mm, false, o.M || IDENT); gl.uniform3fv(u.Q, o.Q); gl.uniform3fv(u.D, o.D); gl.uniform3fv(u.T, o.T); gl.uniform4f(u.nado, o.L / 7.7, o.ph % 6283.1853, puxa || 0, 0);
      gl.uniform3fv(u.olho, q.e); gl.uniform3fv(u.olho2, q.e); gl.uniform3fv(u.luz, q.luz); gl.uniform3fv(u.sol, q.sol); gl.uniform3fv(u.nc, q.nc); gl.uniform2fv(u.nf, q.nf); gl.uniform1f(u.forca, forca || 1);
      gl.drawArrays(gl.TRIANGLES, 0, o.l.n); gl.useProgram(pr);
    }
    var IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    function desenha(l, m, t, uo, cor, tx) {
      if (l.propria) return l.propria(m);
      gl.bindBuffer(gl.ARRAY_BUFFER, l.buf);
      gl.enableVertexAttribArray(L.p); gl.vertexAttribPointer(L.p, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(L.t); gl.vertexAttribPointer(L.t, 2, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(L.c); gl.vertexAttribPointer(L.c, 3, gl.FLOAT, false, 32, 20);
      gl.uniformMatrix4fv(L.m, false, m);
      tx = tx || l.tx || l.tex; gl.uniform1f(L.ut, tx ? 1 : 0); if (tx) gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniform2fv(L.uo, uo || [0, 0]);
      gl.uniform3fv(L.uw, [t, l.vento || 0, l.freq || 1.6]);
      gl.uniform4fv(L.uk, cor || l.uk || BRANCO); poeTinta(L, l.cor);
      gl.uniform1f(L.ua, l.a === 'b' || l.a === 'add' ? .01 : .5);
      gl.uniform1f(L.ue, l.ue || 0);
      var refl = l.refl && pos && pos.tx.r; gl.uniform1f(L.ur, refl ? 1 : 0);
      if (refl) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pos.tx.r); gl.activeTexture(gl.TEXTURE0); gl.uniform2fv(L.ures, [pos.uw, pos.uh]); }
      if (!l.bl) { gl.drawArrays(gl.TRIANGLES, 0, l.n); return; }
      var pl = planos(m), bl = l.bl, ini = -1, fim = 0;
      if (l.refl) { gl.drawArrays(gl.TRIANGLES, 0, l.n); return; }
      for (var i = 0; i < bl.length; i += 8) {
        if (!caixaVe(pl, bl, i)) continue;
        if (ini >= 0 && bl[i] - fim > 600) { gl.drawArrays(gl.TRIANGLES, ini, fim - ini); ini = -1; }   // vão pequeno: sai mais barato desenhar junto
        if (ini < 0) ini = bl[i];
        fim = bl[i] + bl[i + 1];
      }
      if (ini >= 0) gl.drawArrays(gl.TRIANGLES, ini, fim - ini);
    }
    // bichos: lista de { B: ossos (12 números cada), dob } com a mesma malha. modo 1 = passada do brilho das borboletas
    var vivaU = null, SEM_DOB = [0, 0, 0, 0];
    function desenhaVivos(l, lista, PV, modo) {
      if (!lista.length) return;
      var p = prep.pA, q = peleQ; gl.useProgram(p);
      if (!vivaU) { vivaU = {}; ['m', 'B', 'dob', 'olhoA', 'sA', 'bA', 'modo', 'bs', 's', 's2', 'ut', 'ua', 'ue', 'uy', 'ur', 'nc', 'ul', 'nf', 'uk', 'uc', 'ud', 'uh', 'ui', 'ug'].forEach(function (n) { vivaU[n] = gl.getUniformLocation(p, n); }); ['p', 't', 'c', 'n', 'x'].forEach(function (n) { vivaU['a' + n] = gl.getAttribLocation(p, n); }); }
      var u = vivaU; gl.bindBuffer(gl.ARRAY_BUFFER, l.buf);
      [['ap', 3, 0], ['at', 2, 12], ['ac', 3, 20], ['an', 3, 32], ['ax', 4, 44]].forEach(function (a) { gl.enableVertexAttribArray(u[a[0]]); gl.vertexAttribPointer(u[a[0]], a[1], gl.FLOAT, false, 60, a[2]); });
      gl.uniformMatrix4fv(u.m, false, PV); gl.uniform3fv(u.olhoA, q.e); gl.uniform3fv(u.sA, l.sol); gl.uniform3fv(u.bA, l.meio); gl.uniform1f(u.modo, modo || 0); gl.uniform1f(u.bs, l.bs == null ? .5 : l.bs);
      gl.uniform1i(u.s, 0); gl.uniform1i(u.s2, 1); gl.uniform1f(u.ut, l.tx ? 1 : 0); if (l.tx) gl.bindTexture(gl.TEXTURE_2D, l.tx);
      gl.uniform1f(u.ua, modo ? .01 : .5); gl.uniform1f(u.ue, 0); gl.uniform1f(u.uy, 0); gl.uniform1f(u.ur, 0); gl.uniform3fv(u.nc, q.nc); gl.uniform3fv(u.ul, q.ul); gl.uniform2fv(u.nf, q.nf); gl.uniform4fv(u.uk, BRANCO); poeTinta(u, l.cor);
      lista.forEach(function (o) { gl.uniform4fv(u.B, o.B); gl.uniform4fv(u.dob, o.dob || SEM_DOB); gl.drawArrays(gl.TRIANGLES, 0, l.n); });
      gl.useProgram(pr);
    }
    var sprBuf = [];
    function sprite(c, rx, ux, s, sy) {      // quadrado centrado em c, nos eixos rx/ux (já em mundo)
      sy = sy || s;
      var P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      P.forEach(function (q) { sprBuf.push(c[0] + rx[0] * q[0] * s + ux[0] * q[1] * sy, c[1] + rx[1] * q[0] * s + ux[1] * q[1] * sy, c[2] + rx[2] * q[0] * s + ux[2] * q[1] * sy, (q[0] + 1) / 2, (q[1] + 1) / 2, 1, 1, 1); });
    }
    function desenhaSprites(m, tx, cor, modo, ue) {
      if (!sprBuf.length) return;
      atualiza(spriteL, new Float32Array(sprBuf)); sprBuf = [];
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, modo === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      spriteL.a = 'add'; spriteL.ue = ue == null ? 1 : ue; desenha(spriteL, m, 0, null, cor, tx);
      gl.disable(gl.BLEND);
    }
    function sstep(a, b, x) { var f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f); }

    var nQuadro = 0;
    function quadro(ms) {
      var t = ms / 1000, agora = performance.now() / 1000, W = cv.width, H = cv.height;
      if (retro && !op.topo) { retro.ajusta(W, H); W = retro.w; H = retro.h; retro.alvo(); }   // daqui em diante tudo é desenhado pequeno
      // hora: fixa (testes) ou do relógio; a textura do céu é refeita a cada ~5 min de diferença
      var d0 = new Date(), hora = horaFixa != null ? horaFixa : d0.getHours() + d0.getMinutes() / 60 + d0.getSeconds() / 3600;
      if (mapaHora && horaFixa == null) hora = mapaHora(hora);
      if (!F || Math.abs(hora - horaTex) > .08) { F = fase(hora); if (ceuTx) gl.deleteTexture(ceuTx); ceuTx = texCeu(tingeFase(F)); horaTex = hora; }
      var noite = F.noite, nevoa = F.nevoa, luzCena = F.luz;
      if (tom) {   // cor do tema como luz: tinge a iluminação e a névoa (no "colorido", o tom gira devagar)
        var tt = tom.ciclo ? hsv((t / 600) % 1) : tom.cor;
        luzCena = F.luz.map(function (v, i) { return v * (1 - tom.k + tom.k * tt[i]) * (tom.brilho || 1); });
        nevoa = tingeLuz(nevoa, tom.ciclo ? tt : corCeu(noite), tom.ciclo ? .15 : CEU_Q[2], tom.brilho);
      }
      gl.useProgram(pr); gl.uniform3fv(L.ul, luzCena);
      var P, V, e, c, emVoo = 0;
      if (op.topo) { var bb = op.topo; P = ortho(bb[2], bb[2] * H / W, 1, 5000); V = look([bb[0], 3000, bb[1]], [bb[0], 0, bb[1] + .001]); e = [bb[0], 3000, bb[1]]; c = [bb[0], 0, bb[1]]; }
      else {
        var fl = Math.max(0, Math.min(1, (agora - camT0) / camDur)), f = sstep(0, 1, fl);
        emVoo = pos || retro ? 4 * fl * (1 - fl) * camForca : 0;   // 0 parado, 1 no meio do voo (a velocidade)
        camAgora = entre(camDe, camPara, f);
        if (camArco && f < 1) { var sa = Math.sin(Math.PI * f) * camArco; camAgora.e[1] += sa; camAgora.c[1] += sa * .5; }
        mouseS[0] += (mouse[0] - mouseS[0]) * .04; mouseS[1] += (mouse[1] - mouseS[1]) * .04;
        var dv = [camAgora.c[0] - camAgora.e[0], camAgora.c[2] - camAgora.e[2]], dl = Math.hypot(dv[0], dv[1]) || 1, dir = [-dv[1] / dl, 0, dv[0] / dl];
        var sw = op.balanco === false ? 0 : 1;
        e = [camAgora.e[0] + Math.sin(t * .13) * 3 * sw + dir[0] * mouseS[0] * 9, camAgora.e[1] + Math.sin(t * .21) * .8 * sw - mouseS[1] * 3, camAgora.e[2] + Math.cos(t * .11) * 3 * sw + dir[2] * mouseS[0] * 9];
        c = [camAgora.c[0] + dir[0] * mouseS[0] * 25, camAgora.c[1] - mouseS[1] * 12, camAgora.c[2] + dir[2] * mouseS[0] * 25];
        var piso = Math.max(chaoPerto(e[0], e[2], c[0] - e[0], c[2] - e[2]), AGUA) + FOLGA; if (e[1] < piso) { c[1] += piso - e[1]; e[1] = piso; }
        P = persp((op.fov || 55) * Math.PI / 180, retro ? retro.aspecto() : W / H, 2, 6000); V = look(e, c);
      }
      var PV = mul(P, V), R = [V[0], V[4], V[8]], U = [V[1], V[5], V[9]];
      var NF = op.topo ? [1e5, 2e5] : [op.nevoa || 900, 4200];
      gl.uniform3fv(L.nc, nevoa); gl.uniform3fv(L.ucam, e);
      recorte = null; vista = op.pos ? planos(PV) : null;
      // em voo desenha menor (até 70% de cada lado); o desfoque esconde. Na TV antiga a cena já é pequena
      escala = retro ? 1 : 1 - .3 * emVoo;
      var EW = Math.round(W * escala), EH = Math.round(H * escala);
      var usaPos = pos && (op.pos || emVoo > 0);   // no Resort sem a TV, só durante o voo
      if (usaPos) {
        pos.ajusta(W, H); pos.usa(EW, EH);
        // com a câmera parada ou no meio do voo (desfocado), o reflexo é refeito quadro sim, quadro não (a água ondula por cima dele em todos)
        var parada = emVoo > .35 || agora - camT0 > camDur + .1 && Math.abs(mouse[0] - mouseS[0]) + Math.abs(mouse[1] - mouseS[1]) < .02, vale = parada && pos.temReflexo && nQuadro++ % 2;
        var lagoT = op.espelho && !op.topo && !vale ? telaLago(PV) : null; if (!vale) pos.temReflexo = !!lagoT;
        if (lagoT) pos.espelho(function (rw, rh) {   // a cena refletida no plano da água (y 0), sem o que fica embaixo dela
          var S = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), Vm = mul(V, S), Vsm = V.slice(); Vsm[12] = Vsm[13] = Vsm[14] = 0; Vsm = mul(Vsm, S);
          // só o pedaço da tela em que o lago aparece
          var sx0 = Math.floor((lagoT[0] + 1) / 2 * rw), sy0 = Math.floor((lagoT[2] + 1) / 2 * rh);
          gl.enable(gl.SCISSOR_TEST); gl.scissor(sx0, sy0, Math.ceil((lagoT[1] + 1) / 2 * rw) - sx0, Math.ceil((lagoT[3] + 1) / 2 * rh) - sy0);
          gl.clearColor(nevoa[0], nevoa[1], nevoa[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.depthMask(false); gl.uniform2fv(L.nf, [1e5, 2e5]); ceuL.ue = 1; desenha(ceuL, mul(P, Vsm), t, [t * .002, 0], null, ceuTx); pintaGalaxia(mul(P, Vsm), t, noite); gl.depthMask(true);
          gl.uniform2fv(L.nf, NF); gl.uniform1f(L.uy, 1);
          var PVm = mul(P, Vm); recorte = lagoT;
          lotes.forEach(function (l) { if (l.a !== 'b' && l.a !== 'add' && !l.refl && !l.miudo) desenha(l, PVm, t); });
          extras.forEach(function (l) { if (!l.miudo) desenha(l, PVm, t); });   // plantinhas do chão não fazem falta no reflexo
          recorte = null; gl.uniform1f(L.uy, 0);
          gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
          dinamicos.forEach(function (d) { if (d.l.espelhar && d.l.n > 1) desenha(d.l, PVm, t); });
          gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.SCISSOR_TEST);
        });
        pos.alvo();
      }
      gl.viewport(0, 0, EW, EH); gl.clearColor(nevoa[0], nevoa[1], nevoa[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // céu e astros acompanham a câmera, sem profundidade
      gl.depthMask(false); gl.uniform2fv(L.nf, [1e5, 2e5]);
      var Vs = V.slice(); Vs[12] = Vs[13] = Vs[14] = 0; var PVs = mul(P, Vs);
      ceuL.ue = 1; desenha(ceuL, PVs, t, [t * .002, 0], null, ceuTx); pintaGalaxia(PVs, t, noite);
      var elSol = Math.sin(Math.PI * (hora - 6.1) / 12.8) * 38, temSol = elSol > -3, temLua = noite > .45;
      var el = (temSol ? elSol : 28) * Math.PI / 180, ad = [astroXZ[0] * Math.cos(el), Math.sin(el), astroXZ[1] * Math.cos(el)];
      var ar = (function () { var x = [-ad[2], 0, ad[0]], l = Math.hypot(x[0], x[2]); return [x[0] / l, 0, x[2] / l]; })(), au = [ad[1] * ar[2] - ad[2] * ar[1], ad[2] * ar[0] - ad[0] * ar[2], ad[0] * ar[1] - ad[1] * ar[0]];
      au = [-au[0], -au[1], -au[2]]; if (au[1] < 0) au = au.map(function (v) { return -v; });
      var baixo = 1 - sstep(4, 30, elSol), corSol = [1, .97 - baixo * .4, .88 - baixo * .62, 1];
      if (temSol && noite < .8) { sprite([ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], ar, au, 420); desenhaSprites(PVs, TX_SOL, [corSol[0], corSol[1], corSol[2], 1 - noite], 'add'); }
      if (op.arcoIris && temSol && noite < .3) {
        var ra2 = [-astroXZ[1], 0, astroXZ[0]], dirA = [hdir[0] * .8 - ra2[0] * .6, 0, hdir[1] * .8 - ra2[2] * .6], la = Math.hypot(dirA[0], dirA[2]); dirA = [dirA[0] / la, 0, dirA[2] / la];
        var rA = [-dirA[2], 0, dirA[0]];
        sprite([dirA[0] * 3400, 260, dirA[2] * 3400], rA, [0, 1, 0], 1500, 750); desenhaSprites(PVs, TX_ARCO, [1, 1, 1, .2 * (1 - noite * 3)], 'add');
      }
      if (temLua) { sprite([ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], ar, au, 260); desenhaSprites(PVs, TX_LUA, [1, 1, 1, sstep(.45, .9, noite)], 'b'); }
      gl.depthMask(true); gl.uniform2fv(L.nf, NF); gl.uniform3fv(L.usol, temLua && !temSol ? [0, -1, 0] : ad);

      // terreno, água, prédios e objetos
      var blendL = [];
      lotes.forEach(function (l) {
        if (l.soReflexo) return;
        if (l.a === 'b' || l.a === 'add') { blendL.push(l); return; }
        desenha(l, PV, t, l.queda ? [0, t * l.queda] : (l.agua ? [Math.sin(t * .5) * .03 + t * .02, Math.cos(t * .4) * .03] : null));
      });
      var acesa = noite > .5;
      extras.forEach(function (l) {
        var tx = acesa && l.txNoite ? l.txNoite : null, ue0 = l.ue, cor0 = l.cor; if (tx && l.corNoite) l.cor = l.corNoite; if (tx || (acesa && l.neon)) l.ue = 1;
        desenha(l, PV, t, null, null, tx); l.ue = ue0; l.cor = cor0;
      });
      // luz dos materiais brilhantes (gel e peixes): sempre do alto, à esquerda de quem olha, para o brilho nunca sumir
      var luzOlho = (function () { var v = [R[0] * -.45 + U[0] * .75 - (c[0] - e[0]) * .002, R[1] * -.45 + U[1] * .75 + .1, R[2] * -.45 + U[2] * .75 - (c[2] - e[2]) * .002], l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); })();
      peleQ = { e: e, luz: luzCena.map(function (x) { return Math.min(1.15, x); }), sol: luzOlho, nc: nevoa, nf: NF, ul: luzCena };
      moveis.forEach(function (m) { var M = m.fn(t); if (M) desenha(m.l, mul(PV, M), t); });
      cardumes.forEach(function (fn) { fn(t).forEach(function (o) { peixe(o, PV); }); });
      bichos.forEach(function (b) { desenhaVivos(b.l, b.fn(t, noite), PV); });
      dinamicos.forEach(function (d) { var arr = d.fn(t, R, U, e, noite); if (arr && arr.length) { atualiza(d.l, arr); if (d.l.a === 'b' || d.l.a === 'add') blendL.push(d.l); else desenha(d.l, PV, t); } });
      // anel principal e os extras do banco de horas, girando
      anelGiro *= .965; anelPulo *= .94;
      var giro = (op.orbe ? t * .5 : t * 2.6) + anelGiro * .05, ay = anelPos[1] + Math.sin(t * 2.2) * .6 + Math.sin(Math.min(1, anelPulo) * Math.PI) * 4;
      desenha(anelL, mul(PV, modelo(anelPos[0], ay, anelPos[2], giro)), t);
      aneisExtra += (aneisAlvo - aneisExtra) * .03;
      var nE = Math.round(aneisExtra), ex = aneisAte || [anelPos[0] - 60, anelPos[1], anelPos[2] - 80];
      for (var i = 1; i <= nE; i++) {
        var fr = i / (nE + 1), px = anelPos[0] + (ex[0] - anelPos[0]) * fr, pz = anelPos[2] + (ex[2] - anelPos[2]) * fr, py = anelPos[1] + 3 + Math.sin(fr * Math.PI) * 10 + Math.sin(t * 2.2 + i) * .6;
        desenha(saldoL, mul(PV, modelo(px, py, pz, giro + i * .4)), t);
      }
      var gelado = [];
      horasP.forEach(function (h, i) {
        var quer = i < horasN && agora >= h.t0 ? 1 : 0;
        if (quer && h.t0) { h.t0 = 0; for (var k = 0; k < 10; k++) faiscas.push({ t0: agora, a: k / 10 * Math.PI * 2, v: (8 + Math.random() * 8) * h.s, s: h.s, p: h.p }); }
        h.v += (quer - h.v) * .07; if (h.v < .01) return;
        // de perto encolhe: em outras abas a câmera pode passar ao lado de um deles, e ele taparia a tela
        var perto = Math.hypot(h.p[0] - e[0], h.p[1] - e[1], h.p[2] - e[2]) / 48, esc = Math.min(h.s, perto) * h.v * (1 + Math.sin(h.v * Math.PI) * .35);   // passa um pouco do tamanho e volta
        var Mh = modelo(h.p[0], h.p[1] + Math.sin(t * 1.4 + i * 1.7) * h.s * .8, h.p[2], t * (op.orbe ? .9 : 1.8) + i * .9, 0, 0, esc);
        if (gel) gelado.push({ M: Mh, d: perto }); else desenha(horaL, mul(PV, Mh), t);
      });

      // transparentes: sombras, espuma da orla e respingos
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (sombraL) desenha(sombraL, PV, t, null, [1, 1, 1, 1 - noite * .6]);
      blendL.forEach(function (l) {
        if (l.a === 'add') gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        desenha(l, PV, t, l.queda ? [0, t * l.queda] : l.onda ? [t * .01, -.1 + Math.sin(t * .7) * .13] : (l.agua ? [Math.sin(t * .5) * .03 + t * .02, Math.cos(t * .4) * .03] : null), l.onda ? [1, 1, 1, .9 - noite * .4] : null);
      });
      if (gelado.length) gel(gelado, PV, e, luzCena, luzOlho);   // luz sempre do alto, à esquerda de quem olha
      gl.disable(gl.BLEND);

      // reflexo do sol (ou da lua) na água: faixa cintilante do pé da câmera até o horizonte, na direção do astro
      var refl = temSol && noite < .8 ? (.18 + baixo * .8) * (1 - noite) : (temLua ? .45 * sstep(.45, .9, noite) : 0);
      if (refl > .02 && !op.topo) {
        var cr = temSol && noite < .8 ? corSol : [.75, .82, 1, 1], ax = astroXZ, px2 = [-ax[1], 0, ax[0]], q = [];
        [[60, 7], [2600, 190]].forEach(function (s) { q.push([e[0] + ax[0] * s[0], .35, e[2] + ax[1] * s[0], s[1]]); });
        var A0 = q[0], A1 = q[1], vv = t * .08;
        [[A0, -1, 0], [A0, 1, 0], [A1, 1, 1], [A0, -1, 0], [A1, 1, 1], [A1, -1, 1]].forEach(function (k) {
          var p0 = k[0]; sprBuf.push(p0[0] + px2[0] * p0[3] * k[1], p0[1], p0[2] + px2[2] * p0[3] * k[1], (k[1] + 1) / 2, k[2] * 14 + vv, 1, 1, 1);
        });
        desenhaSprites(PV, TX_BRILHO, [cr[0], cr[1], cr[2], refl], 'add');
      }
      // luzes de lâmpadas e janelas de cabanas à noite, e o facho girando do farol
      if (noite > .3) {
        var aL = sstep(.3, .8, noite);
        luzes.forEach(function (lz) { sprite(lz.p, R, U, lz.tam); });
        desenhaSprites(PV, TX_DISCO, [1, .86, .55, aL], 'add');
        fachos.forEach(function (fa) {
          var ang = t * .9, dx = Math.cos(ang), dz = Math.sin(ang), pp = [-dz, 0, dx], o = fa.p, rr = fa.r, q2 = [];
          [[0, 2], [rr, 38]].forEach(function (s) { q2.push([o[0] + dx * s[0], o[1] - s[0] * .02, o[2] + dz * s[0], s[1]]); });
          [[q2[0], -1, 0], [q2[0], 1, 0], [q2[1], 1, 1], [q2[0], -1, 0], [q2[1], 1, 1], [q2[1], -1, 1]].forEach(function (k) {
            var p0 = k[0]; sprBuf.push(p0[0] + pp[0] * p0[3] * k[1], p0[1] + (k[1] > 0 ? p0[3] * .3 : -p0[3] * .3), p0[2] + pp[2] * p0[3] * k[1], k[2], (k[1] + 1) / 2, 1, 1, 1);
          });
          desenhaSprites(PV, TX_FACHO, [1, .97, .8, aL * .6], 'add');
        });
      }
      // faíscas do anel
      faiscas = faiscas.filter(function (fz) { return agora - fz.t0 < 1.1; });
      if (faiscas.length) {
        var al2 = 1;
        faiscas.forEach(function (fz) { var k = agora - fz.t0; al2 = Math.min(al2, 1 - k); var fp = fz.p || [anelPos[0], ay, anelPos[2]], fr2 = fz.v * k * 1.4, fc = Math.cos(fz.a) * fr2, fs2 = Math.sin(fz.a) * fr2; sprite([fp[0] + R[0] * fc + U[0] * fs2, fp[1] + R[1] * fc + U[1] * fs2, fp[2] + R[2] * fc + U[2] * fs2], R, U, 1.6 * fz.s * (1 - k * .6)); });
        desenhaSprites(PV, TX_DISCO, [1, .9, .4, 1], 'add');
      }
      if (usaPos) { pos.compoe([2, 6000], op.pos ? op.dof || [200, 900, .55] : [1, 2, 0], op.pos ? (op.bloom == null ? 1.4 : op.bloom) * (1 - noite * .5) : 0, emVoo, op.galaxia ? noite : 0); gl.useProgram(pr); gl.viewport(0, 0, W, H); }
      // raios de sol em leque e bokeh flutuando (em tela, por cima da composição)
      if (op.raios && temSol && noite < .6 && !op.topo) telaRaios(PVs, ad, t, noite, baixo, W, H);
      // brilho de lente: em tela, numa linha do sol ao centro, quando o sol aparece no quadro
      if (temSol && noite < .6 && !op.topo) {
        var sp = [ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], cl = [PVs[0] * sp[0] + PVs[4] * sp[1] + PVs[8] * sp[2] + PVs[12], PVs[1] * sp[0] + PVs[5] * sp[1] + PVs[9] * sp[2] + PVs[13], 0, PVs[3] * sp[0] + PVs[7] * sp[1] + PVs[11] * sp[2] + PVs[15]];
        if (cl[3] > 0) {
          var sx = cl[0] / cl[3], sy2 = cl[1] / cl[3], vis = (1 - sstep(.85, 1.15, Math.max(Math.abs(sx), Math.abs(sy2)))) * (1 - noite * 1.6) * (.55 + baixo * .45);
          if (vis > .02) {
            var asp = retro ? retro.aspecto() : W / H, I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
            gl.disable(gl.DEPTH_TEST); gl.uniform2fv(L.nf, [1e5, 2e5]);
            var EL = [[0, .5, TX_ARO, [1, .9, .7]], [.35, .05, TX_DISCO, [.6, .8, 1]], [.6, .09, TX_ARO, [.5, 1, .7]], [.85, .03, TX_DISCO, [1, .7, .4]], [1.2, .12, TX_ARO, [.7, .6, 1]], [1.5, .06, TX_DISCO, [.5, .9, 1]], [1.8, .2, TX_ARO, [1, .8, .6]]];
            EL.forEach(function (el2) {
              var cx2 = sx + (0 - sx) * el2[0], cy2 = sy2 + (0 - sy2) * el2[0], s2 = el2[1];
              sprite([cx2, cy2, 0], [1, 0, 0], [0, 1, 0], s2 / asp * (asp > 1 ? 1 : asp), s2 * (asp > 1 ? 1 : asp));
              desenhaSprites(I, el2[2], [el2[3][0], el2[3][1], el2[3][2], vis * .55], 'add');
            });
            gl.enable(gl.DEPTH_TEST); gl.uniform2fv(L.nf, NF);
          }
        }
      }
      gl.depthMask(true);
      if (retro && !op.topo) retro.mostra(t, emVoo);
    }
    // ---- imagem de TV antiga (op.retro = linhas da imagem): a cena é desenhada pequena e sem antisserrilhado; dela sai
    // uma cópia desfocada (halo) e as duas passam pelo shader da TV, em tamanho cheio. A linha tem pelo menos 3 pontos
    // de altura, senão o vão entre elas não aparece; na horizontal a imagem pode ser mais fina ----
    var retro = op.retro ? (function () {
      var pT = prep.pT, pH = prep.pH, pL = prep.pL, l = {}, lh = {}, ll = {}, o = { w: 0, h: 0 }, W = 0, H = 0, hw = 0, hh = 0, quad = gl.createBuffer(), rb = gl.createRenderbuffer();
      function alvo() { return { t: gl.createTexture(), f: gl.createFramebuffer() }; }
      var C = alvo(), A = alvo(), B = alvo(), D = alvo();
      ['s', 'b', 'r', 'tela', 't', 'voo'].forEach(function (n) { l[n] = gl.getUniformLocation(pT, n); }); l.p = gl.getAttribLocation(pT, 'p');
      ['s', 'r', 't', 'larg'].forEach(function (n) { ll[n] = gl.getUniformLocation(pL, n); }); ll.p = gl.getAttribLocation(pL, 'p');
      ['s', 'd', 'tela', 'corte'].forEach(function (n) { lh[n] = gl.getUniformLocation(pH, n); }); lh.p = gl.getAttribLocation(pH, 'p');
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      function mede(a, w, h) {
        gl.bindTexture(gl.TEXTURE_2D, a.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (n) { gl.texParameteri(gl.TEXTURE_2D, n, gl.LINEAR); });
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (n) { gl.texParameteri(gl.TEXTURE_2D, n, gl.CLAMP_TO_EDGE); });
        gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a.t, 0);
      }
      o.ajusta = function (W1, H1) {
        if (W1 === W && H1 === H) return;
        W = W1; H = H1; var k = Math.min(W, H) / op.retro;
        o.w = Math.ceil(W / Math.max(2, Math.round(k))); o.h = Math.ceil(H / Math.max(3, Math.round(k))); hw = Math.ceil(o.w / 2); hh = Math.ceil(o.h / 2);
        mede(A, hw, hh); mede(B, hw, hh); mede(D, W, o.h); mede(C, o.w, o.h);
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, o.w, o.h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      };
      o.aspecto = function () { return W / H; };
      o.alvo = function () { gl.bindFramebuffer(gl.FRAMEBUFFER, C.f); };
      function passa(loc) { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      o.mostra = function (t, voo) {
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disableVertexAttribArray(L.t); gl.disableVertexAttribArray(L.c);
        gl.useProgram(pH); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(lh.s, 0); gl.uniform2f(lh.tela, hw, hh); gl.viewport(0, 0, hw, hh);
        gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.bindTexture(gl.TEXTURE_2D, C.t); gl.uniform2f(lh.d, 1.3 / hw, 0); gl.uniform1f(lh.corte, 1); passa(lh.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform2f(lh.d, 0, 1.3 / hh); gl.uniform1f(lh.corte, 0); passa(lh.p);
        gl.useProgram(pL); gl.bindFramebuffer(gl.FRAMEBUFFER, D.f); gl.viewport(0, 0, W, o.h); gl.bindTexture(gl.TEXTURE_2D, C.t);
        gl.uniform1i(ll.s, 0); gl.uniform2f(ll.r, o.w, o.h); gl.uniform1f(ll.t, t % 60); gl.uniform1f(ll.larg, W); passa(ll.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pT);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, D.t);
        gl.uniform1i(l.s, 0); gl.uniform1i(l.b, 1); gl.uniform2f(l.r, o.w, o.h); gl.uniform2f(l.tela, W, H); gl.uniform1f(l.t, t % 60); gl.uniform1f(l.voo, voo || 0); passa(l.p);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.enable(gl.DEPTH_TEST);
      };
      return o;
    })() : null;
    // ---- pós-processamento (op.pos): a cena vai para um framebuffer com textura de profundidade; um desfoque em 1/4
    // da tela alimenta o glow (só o que é claro) e a profundidade de campo (o longe vai para o desfocado). Com
    // op.espelho, uma passada espelhada em 40% da resolução vira o reflexo do lago. Sem a extensão de textura de
    // profundidade, nada disso liga e a cena sai direto na tela ----
    var pos = op.pos || op.voo ? (function () {
      if (!pB) return null;
      var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
      function tex(w, h, prof) {
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        if (prof) gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        var fl = prof ? gl.NEAREST : gl.LINEAR;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      }
      function fb(cor, prof, rbW, rbH) {
        var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cor, 0);
        if (prof) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, prof, 0);
        else if (rbW) { var rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rbW, rbH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); f.rb = rb; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f;
      }
      var o = { tx: {}, W: 0, H: 0 }, F = {};
      function libera() {
        ['c', 'z', 'a', 'b', 'r'].forEach(function (k) { if (o.tx[k]) gl.deleteTexture(o.tx[k]); });
        ['c', 'a', 'b', 'r'].forEach(function (k) { if (F[k]) { if (F[k].rb) gl.deleteRenderbuffer(F[k].rb); gl.deleteFramebuffer(F[k]); } });
        o.tx = {}; F = {};
      }
      o.ajusta = function (W, H) {
        if (W === o.W && H === o.H) return;
        libera(); o.W = W; o.H = H; var qw = Math.max(1, W >> 2), qh = Math.max(1, H >> 2), rw = Math.max(1, Math.round(W * .4)), rh = Math.max(1, Math.round(H * .4));
        o.tx.c = tex(W, H); o.tx.z = tex(W, H, true); F.c = fb(o.tx.c, o.tx.z);
        o.tx.a = tex(qw, qh); F.a = fb(o.tx.a); o.tx.b = tex(qw, qh); F.b = fb(o.tx.b);
        if (op.espelho) { o.tx.r = tex(rw, rh); F.r = fb(o.tx.r, null, rw, rh); }
        o.q = [qw, qh]; o.r = [rw, rh]; o.temReflexo = false;
      };
      // pedaço do quadro usado agora: em voo ele encolhe sem recriar as texturas (e: escala, e o limite para não ler fora)
      o.usa = function (w, h) { o.uw = w; o.uh = h; o.e = [w / o.W, h / o.H, (w - .5) / o.W, (h - .5) / o.H]; };
      o.espelho = function (desenhaEspelho) { gl.bindFramebuffer(gl.FRAMEBUFFER, F.r); gl.viewport(0, 0, o.r[0], o.r[1]); desenhaEspelho(o.r[0], o.r[1]); };
      o.alvo = function () { gl.bindFramebuffer(gl.FRAMEBUFFER, F.c); };
      function passa(p, loc) { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      o.compoe = function (nf, dof, bloom, voo, nitido) {
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
        gl.disableVertexAttribArray(L.t); gl.disableVertexAttribArray(L.c);
        gl.useProgram(pB); gl.uniform1i(lB.s, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.a); gl.viewport(0, 0, o.q[0], o.q[1]); gl.bindTexture(gl.TEXTURE_2D, o.tx.c); gl.uniform2fv(lB.d, [2 / o.W, 0]); gl.uniform4fv(lB.e, o.e); passa(pB, lB.p); gl.uniform4fv(lB.e, BRANCO);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.b); gl.bindTexture(gl.TEXTURE_2D, o.tx.a); gl.uniform2fv(lB.d, [0, 1 / o.q[1]]); passa(pB, lB.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.a); gl.bindTexture(gl.TEXTURE_2D, o.tx.b); gl.uniform2fv(lB.d, [1.6 / o.q[0], 0]); passa(pB, lB.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.b); gl.bindTexture(gl.TEXTURE_2D, o.tx.a); gl.uniform2fv(lB.d, [0, 1.6 / o.q[1]]); passa(pB, lB.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, o.W, o.H);
        gl.useProgram(pC); gl.uniform1i(lC.s, 0); gl.uniform1i(lC.z, 1); gl.uniform1i(lC.b, 2);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tx.c);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.tx.z);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, o.tx.b);
        gl.uniform4fv(lC.k, [dof[0], dof[1], dof[2], bloom]); gl.uniform2fv(lC.nf, nf); gl.uniform2fv(lC.px, [1 / o.W, 1 / o.H]); gl.uniform4fv(lC.e, o.e); gl.uniform1f(lC.voo, voo || 0); gl.uniform1f(lC.ceu, nitido || 0);   // nitido: o céu fica fora do desfoque de distância (estrelas)
        passa(pC, lC.p);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
        gl.enable(gl.DEPTH_TEST);
      };
      return o;
    })() : null;
    // raios de sol (leque girando devagar) e bokeh (discos desfocados que flutuam), em tela, sobre a composição
    var TX_RAIOS = op.raios ? texCanvas(256, 256, function (x, w, h) {
      var r = rnd(21); x.translate(w / 2, h / 2);
      for (var i = 0; i < 26; i++) {
        var a = r() * Math.PI * 2, larg = .03 + r() * .07, g = x.createRadialGradient(0, 0, 4, 0, 0, w / 2);
        g.addColorStop(0, 'rgba(255,255,240,' + (.25 + r() * .3).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,255,240,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, w / 2, a - larg, a + larg); x.closePath(); x.fill();
      }
    }, false) : null;
    var TX_BOKEH = op.raios ? texCanvas(64, 64, function (x, w, h) {
      x.beginPath(); for (var k = 0; k < 6; k++) { var a = k / 6 * Math.PI * 2 + .3; x.lineTo(32 + Math.cos(a) * 29, 32 + Math.sin(a) * 29); } x.closePath();
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.8, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,.8)');
      x.fillStyle = g; x.fill();
    }, false) : null;
    var BOK = []; (function () { var r = rnd(33); for (var i = 0; i < 14; i++) BOK.push({ x: r() * 2 - 1, y: r() * 2 - 1, s: .03 + r() * .07, v: .01 + r() * .02, ph: r() * 6, c: [[.6, 1, .9], [.6, .85, 1], [1, 1, .85], [.8, 1, .6]][i % 4] }); })();
    function telaRaios(PVs, ad, t, noite, baixo, W, H) {
      var sp = [ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], cw = PVs[3] * sp[0] + PVs[7] * sp[1] + PVs[11] * sp[2] + PVs[15];
      var I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), asp = W / H;
      gl.disable(gl.DEPTH_TEST); gl.uniform2fv(L.nf, [1e5, 2e5]);
      if (cw > 0) {
        var sx = (PVs[0] * sp[0] + PVs[4] * sp[1] + PVs[8] * sp[2] + PVs[12]) / cw, sy = (PVs[1] * sp[0] + PVs[5] * sp[1] + PVs[9] * sp[2] + PVs[13]) / cw;
        var vis = (1 - sstep(.9, 1.6, Math.max(Math.abs(sx), Math.abs(sy)))) * (1 - noite * 1.6);
        if (vis > .02) {
          var a = t * .02, ca = Math.cos(a), sa = Math.sin(a), s = 1.5;
          sprite([sx, sy, 0], [ca * s / asp, sa * s, 0], [-sa * s / asp, ca * s, 0], 1); desenhaSprites(I, TX_RAIOS, [1, .97, .85, vis * (.5 + baixo * .3)], 'add');
        }
      }
      BOK.forEach(function (b) {
        var y = ((b.y + 1 + t * b.v) % 2) - 1, x = b.x + Math.sin(t * .2 + b.ph) * .05, s = b.s;
        sprite([x, y, 0], [s / asp, 0, 0], [0, s, 0], 1);
        desenhaSprites(I, TX_BOKEH, [b.c[0], b.c[1], b.c[2], (.16 + .1 * Math.sin(t * .5 + b.ph)) * (1 - noite * .8)], 'add');
      });
      gl.enable(gl.DEPTH_TEST);
    }
    return {
      quadro: quadro, pronto: function () { return pronto; }, carregou: ok, cam: cam, gl: gl, mundo: mundo,
      tomada: tomada, evento: evento, saldo: saldo, horas: horas,
      mouse: function (x, y) { mouse[0] = Math.max(-1, Math.min(1, x)); mouse[1] = Math.max(-1, Math.min(1, y)); },
      hora: function (h) { horaFixa = h; F = null; },
      mapaHora: function (fn) { mapaHora = fn; F = null; },
      // cores do tema nos objetos: { a, b: cores, agua, fAgua: cor e força da água, ciclo: colorido }; nada = originais
      tinta: function (o) { tintas = o || null; tintaN++; F = null; },
      tom: function (cor, k, ciclo, brilho, ceu) { tom = cor || ciclo ? { cor: cor || [1, 1, 1], k: k == null ? .3 : k, ciclo: !!ciclo, brilho: brilho, ceu: ceu } : null; F = null; }
    };
  }
