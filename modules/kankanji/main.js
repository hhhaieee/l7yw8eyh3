/* ===== 站方播放器解码器（原样内嵌，goja 实测通过）===== */
(function () {
  function __noop() { return __jq(); }
  var __methods = ("ready get post ajax getJSON html text append attr css addClass removeClass show hide val each on click find parent children remove empty prop appendTo before after load ajaxSetup extend").split(" ");
  function __jq() {
    var o = {};
    for (var i = 0; i < __methods.length; i++) o[__methods[i]] = __noop;
    return o;
  }
  // md5(x) -> 32 位小写 hex（解码器固定用 md5("test") 作密钥）
  // 纯 JS md5 fallback（若宿主未提供 md5Hex）
  function __md5cycle(x, k) {
    var a=x[0],b=x[1],c=x[2],d=x[3];
    a=__ff(a,b,c,d,k[0],7,-680876936);d=__ff(d,a,b,c,k[1],12,-389564586);c=__ff(c,d,a,b,k[2],17,606105819);b=__ff(b,c,d,a,k[3],22,-1044525330);
    a=__ff(a,b,c,d,k[4],7,-176418897);d=__ff(d,a,b,c,k[5],12,1200080426);c=__ff(c,d,a,b,k[6],17,-1473231341);b=__ff(b,c,d,a,k[7],22,-45705983);
    a=__ff(a,b,c,d,k[8],7,1770035416);d=__ff(d,a,b,c,k[9],12,-1958414417);c=__ff(c,d,a,b,k[10],17,-42063);b=__ff(b,c,d,a,k[11],22,-1990404162);
    a=__ff(a,b,c,d,k[12],7,1804603682);d=__ff(d,a,b,c,k[13],12,-40341101);c=__ff(c,d,a,b,k[14],17,-1502002290);b=__ff(b,c,d,a,k[15],22,1236535329);
    a=__gg(a,b,c,d,k[1],5,-165796510);d=__gg(d,a,b,c,k[6],9,-1069501632);c=__gg(c,d,a,b,k[11],14,643717713);b=__gg(b,c,d,a,k[0],20,-373897302);
    a=__gg(a,b,c,d,k[5],5,-701558691);d=__gg(d,a,b,c,k[10],9,38016083);c=__gg(c,d,a,b,k[15],14,-660478335);b=__gg(b,c,d,a,k[4],20,-405537848);
    a=__gg(a,b,c,d,k[9],5,568446438);d=__gg(d,a,b,c,k[14],9,-1019803690);c=__gg(c,d,a,b,k[3],14,-187363961);b=__gg(b,c,d,a,k[8],20,1163531501);
    a=__gg(a,b,c,d,k[13],5,-1444681467);d=__gg(d,a,b,c,k[2],9,-51403784);c=__gg(c,d,a,b,k[7],14,1735328473);b=__gg(b,c,d,a,k[12],20,-1926607734);
    a=__hh(a,b,c,d,k[5],4,-378558);d=__hh(d,a,b,c,k[8],11,-2022574463);c=__hh(c,d,a,b,k[11],16,1839030562);b=__hh(b,c,d,a,k[14],23,-35309556);
    a=__hh(a,b,c,d,k[1],4,-1530992060);d=__hh(d,a,b,c,k[4],11,1272893353);c=__hh(c,d,a,b,k[7],16,-155497632);b=__hh(b,c,d,a,k[10],23,-1094730640);
    a=__hh(a,b,c,d,k[13],4,681279174);d=__hh(d,a,b,c,k[0],11,-358537222);c=__hh(c,d,a,b,k[3],16,-722521979);b=__hh(b,c,d,a,k[6],23,76029189);
    a=__hh(a,b,c,d,k[9],4,-640364487);d=__hh(d,a,b,c,k[12],11,-421815835);c=__hh(c,d,a,b,k[15],16,530742520);b=__hh(b,c,d,a,k[2],23,-995338651);
    a=__ii(a,b,c,d,k[0],6,-198630844);d=__ii(d,a,b,c,k[7],10,1126891415);c=__ii(c,d,a,b,k[14],15,-1416354905);b=__ii(b,c,d,a,k[5],21,-57434055);
    a=__ii(a,b,c,d,k[12],6,1700485571);d=__ii(d,a,b,c,k[3],10,-1894986606);c=__ii(c,d,a,b,k[10],15,-1051523);b=__ii(b,c,d,a,k[1],21,-2054922799);
    a=__ii(a,b,c,d,k[8],6,1873313359);d=__ii(d,a,b,c,k[15],10,-30611744);c=__ii(c,d,a,b,k[6],15,-1560198380);b=__ii(b,c,d,a,k[13],21,1309151649);
    a=__ii(a,b,c,d,k[4],6,-145523070);d=__ii(d,a,b,c,k[11],10,-1120210379);c=__ii(c,d,a,b,k[2],15,718787259);b=__ii(b,c,d,a,k[9],21,-343485551);
    x[0]=__add32(a,x[0]);x[1]=__add32(b,x[1]);x[2]=__add32(c,x[2]);x[3]=__add32(d,x[3]);
  }
  function __cmn(q,a,b,x,s,t){a=__add32(__add32(a,q),__add32(x,t));return __add32((a<<s)|(a>>>(32-s)),b);}
  function __ff(a,b,c,d,x,s,t){return __cmn((b&c)|((~b)&d),a,b,x,s,t);}
  function __gg(a,b,c,d,x,s,t){return __cmn((b&d)|(c&(~d)),a,b,x,s,t);}
  function __hh(a,b,c,d,x,s,t){return __cmn(b^c^d,a,b,x,s,t);}
  function __ii(a,b,c,d,x,s,t){return __cmn(c^(b|(~d)),a,b,x,s,t);}
  function __add32(a,b){return (a+b)&0xFFFFFFFF;}
  var __hexchr="0123456789abcdef".split("");
  function __rhex(n){var s="",j;for(j=0;j<4;j++)s+=__hexchr[(n>>(j*8+4))&0x0f]+__hexchr[(n>>(j*8))&0x0f];return s;}
  function __md5blk(s){var b=[],i;for(i=0;i<64;i+=4)b[i>>2]=s.charCodeAt(i)+(s.charCodeAt(i+1)<<8)+(s.charCodeAt(i+2)<<16)+(s.charCodeAt(i+3)<<24);return b;}
  function __md5js(s) {
    s=String(s);var n=s.length,state=[1732584193,-271733879,-1732584194,271733878],i;
    for(i=64;i<=n;i+=64)__md5cycle(state,__md5blk(s.substring(i-64,i)));
    s=s.substring(i-64);var tail=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
    for(i=0;i<s.length;i++)tail[i>>2]|=s.charCodeAt(i)<<((i%4)<<3);
    tail[i>>2]|=0x80<<((i%4)<<3);if(i>55){__md5cycle(state,tail);for(i=0;i<16;i++)tail[i]=0;}
    tail[14]=n*8;__md5cycle(state,tail);
    var out="";for(i=0;i<state.length;i++)out+=__rhex(state[i]);return out;
  }
  function __md5(s){return __md5js(s);}
var md5 = __md5, MD5 = __md5;
  var atob = function (s) { return host.base64DecodeBinary ? host.base64DecodeBinary(String(s)) : __atob(String(s)); };
  var btoa = function (s) { return host.base64EncodeBinary ? host.base64EncodeBinary(String(s)) : __btoa(String(s)); };
  function __atob(b64){var bytes=host.base64Decode(String(b64)),out="";for(var i=0;i<bytes.length;i++)out+=String.fromCharCode(bytes[i]&0xff);return out;}
  function __btoa(bin){var arr=[];for(var i=0;i<bin.length;i++)arr.push(bin.charCodeAt(i)&0xff);return host.base64Encode(arr);}
  var document = { getElementById: __jq, querySelector: function(){return null;}, addEventListener: function(){}, createElement: __jq, body: __jq(), head: __jq() };
  var navigator = { userAgent: "Mozilla/5.0" };
  var location = { href: "", search: "" };
  var setTimeout = function(){}, setInterval = function(){}, clearTimeout=function(){}, clearInterval=function(){};
  var alert = function(){}, console = { log: function(){}, warn: function(){}, error: function(){} };
  var $ = __jq, jQuery = __jq;
  function getQueryString(){return "";}
  var Hls = { isSupported: function(){return false;}, Events: {} };
  function ArtPlayer(){return {on:function(){},video:{}};}
  var window = this, self = this, top = this, parent = this;
  /*解码脚本开始*/


	var _0xodE='jsjiami.com.v7';var _0x339739=_0xc8b6;function _0xc8b6(_0x132e9c,_0x3bac0f){var _0x522abc=_0x522a();return _0xc8b6=function(_0xc8b60,_0x57d319){_0xc8b60=_0xc8b60-0x16c;var _0x4ea12d=_0x522abc[_0xc8b60];if(_0xc8b6['RSlBqN']===undefined){var _0x2ce2c3=function(_0x45aca6){var _0x5983af='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';var _0x7a859a='',_0x4540b4='';for(var _0xd27b70=0x0,_0x21873b,_0x56a6ef,_0x21ea31=0x0;_0x56a6ef=_0x45aca6['charAt'](_0x21ea31++);~_0x56a6ef&&(_0x21873b=_0xd27b70%0x4?_0x21873b*0x40+_0x56a6ef:_0x56a6ef,_0xd27b70++%0x4)?_0x7a859a+=String['fromCharCode'](0xff&_0x21873b>>(-0x2*_0xd27b70&0x6)):0x0){_0x56a6ef=_0x5983af['indexOf'](_0x56a6ef);}for(var _0x50a11e=0x0,_0xd90138=_0x7a859a['length'];_0x50a11e<_0xd90138;_0x50a11e++){_0x4540b4+='%'+('00'+_0x7a859a['charCodeAt'](_0x50a11e)['toString'](0x10))['slice'](-0x2);}return decodeURIComponent(_0x4540b4);};var _0x32cfec=function(_0x5b8330,_0xc5d01c){var _0x53521c=[],_0x10a2d7=0x0,_0x554d64,_0x20a833='';_0x5b8330=_0x2ce2c3(_0x5b8330);var _0x1792fa;for(_0x1792fa=0x0;_0x1792fa<0x100;_0x1792fa++){_0x53521c[_0x1792fa]=_0x1792fa;}for(_0x1792fa=0x0;_0x1792fa<0x100;_0x1792fa++){_0x10a2d7=(_0x10a2d7+_0x53521c[_0x1792fa]+_0xc5d01c['charCodeAt'](_0x1792fa%_0xc5d01c['length']))%0x100,_0x554d64=_0x53521c[_0x1792fa],_0x53521c[_0x1792fa]=_0x53521c[_0x10a2d7],_0x53521c[_0x10a2d7]=_0x554d64;}_0x1792fa=0x0,_0x10a2d7=0x0;for(var _0x26a7b=0x0;_0x26a7b<_0x5b8330['length'];_0x26a7b++){_0x1792fa=(_0x1792fa+0x1)%0x100,_0x10a2d7=(_0x10a2d7+_0x53521c[_0x1792fa])%0x100,_0x554d64=_0x53521c[_0x1792fa],_0x53521c[_0x1792fa]=_0x53521c[_0x10a2d7],_0x53521c[_0x10a2d7]=_0x554d64,_0x20a833+=String['fromCharCode'](_0x5b8330['charCodeAt'](_0x26a7b)^_0x53521c[(_0x53521c[_0x1792fa]+_0x53521c[_0x10a2d7])%0x100]);}return _0x20a833;};_0xc8b6['UBGxVg']=_0x32cfec,_0x132e9c=arguments,_0xc8b6['RSlBqN']=!![];}var _0x5bbd68=_0x522abc[0x0],_0x186a4e=_0xc8b60+_0x5bbd68,_0xfb3fe2=_0x132e9c[_0x186a4e];return!_0xfb3fe2?(_0xc8b6['OPnrzA']===undefined&&(_0xc8b6['OPnrzA']=!![]),_0x4ea12d=_0xc8b6['UBGxVg'](_0x4ea12d,_0x57d319),_0x132e9c[_0x186a4e]=_0x4ea12d):_0x4ea12d=_0xfb3fe2,_0x4ea12d;},_0xc8b6(_0x132e9c,_0x3bac0f);}(function(_0x287d00,_0x4a0874,_0x32b800,_0x4adaa3,_0x5487bf,_0x2bf01d,_0x8bf29e){return _0x287d00=_0x287d00>>0x1,_0x2bf01d='hs',_0x8bf29e='hs',function(_0x5b3270,_0x45ff12,_0x56121e,_0x2b7f53,_0x38e330){var _0x1f848f=_0xc8b6;_0x2b7f53='tfi',_0x2bf01d=_0x2b7f53+_0x2bf01d,_0x38e330='up',_0x8bf29e+=_0x38e330,_0x2bf01d=_0x56121e(_0x2bf01d),_0x8bf29e=_0x56121e(_0x8bf29e),_0x56121e=0x0;var _0x532449=_0x5b3270();while(!![]&&--_0x4adaa3+_0x45ff12){try{_0x2b7f53=parseInt(_0x1f848f(0x2e6,'SAV5'))/0x1+parseInt(_0x1f848f(0x2a2,'Xv$n'))/0x2*(-parseInt(_0x1f848f(0x260,'aKV6'))/0x3)+parseInt(_0x1f848f(0x2b2,'GDH('))/0x4*(-parseInt(_0x1f848f(0x236,'&($Q'))/0x5)+-parseInt(_0x1f848f(0x364,'^yKU'))/0x6*(-parseInt(_0x1f848f(0x302,'RMZI'))/0x7)+parseInt(_0x1f848f(0x2b9,')XI1'))/0x8*(-parseInt(_0x1f848f(0x18c,'opRX'))/0x9)+parseInt(_0x1f848f(0x31f,')XI1'))/0xa*(parseInt(_0x1f848f(0x332,'a*nW'))/0xb)+parseInt(_0x1f848f(0x2db,'CO*Q'))/0xc;}catch(_0x46b391){_0x2b7f53=_0x56121e;}finally{_0x38e330=_0x532449[_0x2bf01d]();if(_0x287d00<=_0x4adaa3)_0x56121e?_0x5487bf?_0x2b7f53=_0x38e330:_0x5487bf=_0x38e330:_0x56121e=_0x38e330;else{if(_0x56121e==_0x5487bf['replace'](/[HyRuASEebKMITLwxPtqWf=]/g,'')){if(_0x2b7f53===_0x45ff12){_0x532449['un'+_0x2bf01d](_0x38e330);break;}_0x532449[_0x8bf29e](_0x38e330);}}}}}(_0x32b800,_0x4a0874,function(_0x3d2cbd,_0x2ac93b,_0x5c8f24,_0x403292,_0x37106f,_0x5dea5c,_0x2cdc02){return _0x2ac93b='\x73\x70\x6c\x69\x74',_0x3d2cbd=arguments[0x0],_0x3d2cbd=_0x3d2cbd[_0x2ac93b](''),_0x5c8f24='\x72\x65\x76\x65\x72\x73\x65',_0x3d2cbd=_0x3d2cbd[_0x5c8f24]('\x76'),_0x403292='\x6a\x6f\x69\x6e',(0x1bbf94,_0x3d2cbd[_0x403292](''));});}(0x180,0xcc459,_0x522a,0xc2),_0x522a)&&(_0xodE=0xc2);self==top&&($('head')[_0x339739(0x22f,'[hIY')](_0x339739(0x3ae,'nChX')),$('body')[_0x339739(0x1af,'Tsm9')]('404')['show']());function getQueryString(_0x269e8c){var _0x37ef21=_0x339739,_0xc8d32a={'YiEjZ':function(_0x3657fd,_0x33b24c){return _0x3657fd(_0x33b24c);},'Dcohf':_0x37ef21(0x3b4,'aKV6'),'hvrhg':function(_0x187f92,_0x38a6b2){return _0x187f92(_0x38a6b2);},'dPFDI':_0x37ef21(0x2e8,'Tsm9'),'FkcDo':_0x37ef21(0x341,'$YLu'),'beMwi':function(_0x4f6ae4,_0x4588e5){return _0x4f6ae4+_0x4588e5;},'qmvBj':'=([^&]*)(&|$)','RaWMn':function(_0x5bf461,_0x11cf77){return _0x5bf461!=_0x11cf77;},'edxzF':_0x37ef21(0x192,'bmXV')},_0x13fdbf=new RegExp(_0xc8d32a['beMwi'](_0xc8d32a[_0x37ef21(0x2ed,'p]sR')]('(^|&)',_0x269e8c),_0xc8d32a['qmvBj']),'i'),_0x131778=window['location'][_0x37ef21(0x27b,'GDH(')][_0x37ef21(0x280,'X#Qc')](0x1)[_0x37ef21(0x1b1,'aKV6')](_0x13fdbf);if(_0xc8d32a[_0x37ef21(0x32e,'K2Lz')](_0x131778,null)){if(_0xc8d32a[_0x37ef21(0x3aa,'c*za')]===_0x37ef21(0x2d4,'opRX'))_0xc8d32a['YiEjZ'](_0x5983af,_0xc8d32a[_0x37ef21(0x2be,'a*nW')])['html'](_0x37ef21(0x215,'#GtN')),_0xc8d32a[_0x37ef21(0x1a2,'Y2nL')](_0x7a859a,_0xc8d32a[_0x37ef21(0x3a3,']a%W')])['html'](_0xc8d32a['FkcDo'])['show']();else return _0xc8d32a[_0x37ef21(0x286,'qua&')](unescape,_0x131778[0x2]);}return null;}function loadStart(){var _0x656150=_0x339739,_0x10ed5a={'hIvSe':function(_0x287017,_0x104cd4){return _0x287017(_0x104cd4);},'Tbvrk':_0x656150(0x369,'opRX')};_0x10ed5a['hIvSe']($,_0x656150(0x171,'3OUF'))['hide'](),$(_0x10ed5a['Tbvrk'])[_0x656150(0x246,'Xv$n')]();}function loadError(_0x1cc16e){var _0x4bac58=_0x339739,_0xeb7b07={'AxmTi':function(_0x3984bf,_0x291218){return _0x3984bf(_0x291218);},'zvqvq':'#start','WUham':function(_0x215aa3,_0x534f8a){return _0x215aa3(_0x534f8a);},'Zncsz':_0x4bac58(0x338,'[hIY'),'YKEpa':function(_0x1f7b1f,_0x280e4e){return _0x1f7b1f(_0x280e4e);}};_0xeb7b07[_0x4bac58(0x289,'o&NS')]($,_0xeb7b07['zvqvq'])[_0x4bac58(0x19e,'yQjw')](),_0xeb7b07[_0x4bac58(0x210,'o&NS')]($,_0xeb7b07[_0x4bac58(0x33a,'qua&')])[_0x4bac58(0x1a0,'0qaf')](),_0xeb7b07[_0x4bac58(0x183,'mM4f')]($,_0xeb7b07[_0x4bac58(0x2c8,'3OUF')])['html'](_0x1cc16e);}function loadSuccess(){var _0x22218a=_0x339739,_0x4a3e68={'znuLM':function(_0x4804b2,_0x4758e2){return _0x4804b2(_0x4758e2);},'LpjHd':'#a1'};_0x4a3e68[_0x22218a(0x248,'CO*Q')]($,_0x22218a(0x1bf,'krE4'))[_0x22218a(0x384,'M17I')](),_0x4a3e68[_0x22218a(0x178,')XI1')]($,'#loading')[_0x22218a(0x19b,'CO*Q')](),$(_0x4a3e68['LpjHd'])[_0x22218a(0x199,'$YLu')]();}var cookie={'set':function(_0x127cf0,_0x4ccc96,_0x2e4505){var _0x280ad8=_0x339739,_0x534996={'JynTs':function(_0x31adb6,_0x45ed8e){return _0x31adb6+_0x45ed8e;},'cMZOG':function(_0x1802e6,_0x3bdadc){return _0x1802e6*_0x3bdadc;},'cEabq':function(_0x3ab863,_0x307842){return _0x3ab863*_0x307842;},'wOTAR':_0x280ad8(0x2a8,'SAV5'),'FOaOC':_0x280ad8(0x193,'5C)4'),'KEGzz':function(_0x1f2880,_0x3c9c10){return _0x1f2880+_0x3c9c10;},'BPlhp':function(_0x23674a,_0xf7e4ed){return _0x23674a(_0xf7e4ed);},'jfpOZ':_0x280ad8(0x194,'3Jbe')},_0x1d39ea=new Date();_0x1d39ea['setTime'](_0x534996['JynTs'](_0x1d39ea[_0x280ad8(0x27f,'a$y%')](),_0x534996[_0x280ad8(0x1c9,'Y2nL')](_0x534996[_0x280ad8(0x317,'I4#d')](_0x534996[_0x280ad8(0x388,')XI1')](_0x2e4505,0x18),0x3c),0x3c)*0x3e8));var _0x310822=document[_0x280ad8(0x29c,'cN72')][_0x280ad8(0x2c4,'cEfB')](new RegExp(_0x534996[_0x280ad8(0x3ca,'Mocd')]+_0x127cf0+_0x534996[_0x280ad8(0x1da,'opRX')]));document['cookie']=_0x534996['KEGzz'](_0x534996[_0x280ad8(0x329,'$YLu')](_0x127cf0,'='),_0x534996['BPlhp'](escape,_0x4ccc96))+_0x534996[_0x280ad8(0x2e1,'[hIY')]+_0x1d39ea[_0x280ad8(0x187,'RMZI')]();},'get':function(_0x1ebf8c){var _0x1d2a75=_0x339739,_0x59c1a4={'MgYFP':function(_0x1fc41c,_0x567964){return _0x1fc41c+_0x567964;},'gaeaa':_0x1d2a75(0x322,'c*za'),'YSjoo':'=([^;]*)(;|$)','ybuZG':function(_0x13a3bb,_0x5b2f63){return _0x13a3bb!=_0x5b2f63;},'dOgOZ':function(_0x341819,_0xcff015){return _0x341819(_0xcff015);}},_0xa50e77=document[_0x1d2a75(0x297,'CO*Q')]['match'](new RegExp(_0x59c1a4[_0x1d2a75(0x362,'cN72')](_0x59c1a4[_0x1d2a75(0x1ea,'&($Q')],_0x1ebf8c)+_0x59c1a4[_0x1d2a75(0x2ae,'zU]R')]));if(_0x59c1a4['ybuZG'](_0xa50e77,null))return _0x59c1a4['dOgOZ'](unescape,_0xa50e77[0x2]);},'put':function(_0x1f677d){var _0x5c8e16=_0x339739,_0x5bd902=_0x1f677d[_0x5c8e16(0x231,'o&NS')](/[^a-z]+/ig,''),_0x5bd902=_0x5bd902['substring'](_0x5bd902[_0x5c8e16(0x278,'hv3k')]-0x20);return _0x5bd902;},'remove':function(_0x22eebe){var _0x40f3e9=_0x339739;this[_0x40f3e9(0x235,'kN[D')](_0x22eebe,0x1,-0x1);}},tools={'isEmpty':function(_0x771a33){var _0x36aeb5=_0x339739,_0x23b325={'cTFlc':function(_0xe85917,_0x23692a){return _0xe85917==_0x23692a;},'GjFlu':'undefined','psJoi':function(_0x2c8a33,_0x3b71b0){return _0x2c8a33==_0x3b71b0;}};return _0x23b325[_0x36aeb5(0x38f,'^yKU')](typeof _0x771a33,_0x23b325['GjFlu'])||_0x23b325[_0x36aeb5(0x1b9,')XI1')](_0x771a33,null)||_0x23b325[_0x36aeb5(0x2ba,'Mocd')](_0x771a33,'');},'contains':function(_0x396afc,_0x15ad7a){var _0x28215f=_0x339739;return _0x396afc[_0x28215f(0x2c9,'SAV5')](_0x15ad7a)!=-0x1;}};function formatSeconds(_0xf17c78){var _0xf98f31=_0x339739,_0x2fbe9d={'vjVkP':function(_0xb9896f,_0x2a0a93){return _0xb9896f<_0x2a0a93;},'AIwwV':function(_0x47323d,_0x290afb){return _0x47323d|_0x290afb;},'btbHm':function(_0x1b5c16,_0x3e12eb){return _0x1b5c16<<_0x3e12eb;},'MTSjg':function(_0x467d5a,_0x13477d){return _0x467d5a+_0x13477d;},'tGTZQ':function(_0x30ef3d,_0x419a76){return _0x30ef3d<<_0x419a76;},'WsAtT':function(_0x2a1343,_0x2651b6){return _0x2a1343&_0x2651b6;},'nSVqX':function(_0x42d88f,_0x418e2b){return _0x42d88f(_0x418e2b);},'nnpui':function(_0x21b557,_0x5b21c5){return _0x21b557>_0x5b21c5;},'XZmVM':function(_0x553cde,_0xd1a0a6){return _0x553cde(_0xd1a0a6);},'xfEUe':function(_0x247c40,_0x596138){return _0x247c40%_0x596138;},'ZDhkH':function(_0x35bdb6,_0x5511e4){return _0x35bdb6/_0x5511e4;},'fEXeJ':function(_0x27a482,_0x28ac60){return _0x27a482+_0x28ac60;},'dTBRP':function(_0x21ff28,_0x5e69dd,_0x3572f4){return _0x21ff28(_0x5e69dd,_0x3572f4);},'AMOSo':function(_0x434c5c,_0x25414b){return _0x434c5c!==_0x25414b;},'yOrAQ':_0xf98f31(0x16d,'&($Q'),'GOaGT':function(_0x52de49,_0x1f5eca){return _0x52de49+_0x1f5eca;},'MQLwr':function(_0x57ab8b,_0x120400){return _0x57ab8b+_0x120400;},'gzZKN':'00:','XdHyk':function(_0x139555,_0x38b612,_0x19ff2e){return _0x139555(_0x38b612,_0x19ff2e);},'vcnrQ':function(_0x49c0e9,_0x54ef78){return _0x49c0e9>_0x54ef78;},'MYtyE':function(_0x501e71,_0xb8ba21,_0x262689){return _0x501e71(_0xb8ba21,_0x262689);}},_0x94f61=_0x2fbe9d['nSVqX'](parseInt,_0xf17c78),_0x56f269=0x0,_0xd24f0e=0x0;if(_0x2fbe9d[_0xf98f31(0x170,'SAV5')](_0x94f61,0x3c)){_0x56f269=_0x2fbe9d[_0xf98f31(0x26e,'mM4f')](parseInt,_0x94f61/0x3c),_0x94f61=_0x2fbe9d['XZmVM'](parseInt,_0x2fbe9d['xfEUe'](_0x94f61,0x3c));_0x2fbe9d[_0xf98f31(0x321,'aKV6')](_0x56f269,0x3c)&&(_0xd24f0e=parseInt(_0x2fbe9d[_0xf98f31(0x389,'0qaf')](_0x56f269,0x3c)),_0x56f269=_0x2fbe9d['nSVqX'](parseInt,_0x2fbe9d[_0xf98f31(0x221,'SotE')](_0x56f269,0x3c)));var _0x161d8e=_0x2fbe9d[_0xf98f31(0x3b2,'krE4')]('',_0x2fbe9d[_0xf98f31(0x2ec,'X#Qc')](prefixInteger,_0x2fbe9d['nSVqX'](parseInt,_0x94f61),0x2))+'';}else{if(_0x2fbe9d[_0xf98f31(0x287,'K2Lz')](_0x2fbe9d[_0xf98f31(0x250,'cN72')],_0xf98f31(0x176,'X#Qc'))){_0x33a15b=_0x2ce8fd[_0xf98f31(0x186,'a*nW')](_0x371577);if(_0x2fbe9d[_0xf98f31(0x2de,'krE4')](_0x172620,0x80))_0x43ff78+=_0x10899d[_0xf98f31(0x21f,'[hIY')](_0x46e302),_0x1f52cf++;else _0x3182c8>0xbf&&_0x19c881<0xe0?(_0x36e078=_0x1c6061[_0xf98f31(0x18b,'cN72')](_0x3801f0+0x1),_0x3447d0+=_0x54b7ed['fromCharCode'](_0x2fbe9d['AIwwV'](_0x2fbe9d['btbHm'](_0x4832eb&0x1f,0x6),_0x52b6d6&0x3f)),_0x19c643+=0x2):(_0x4490db=_0x3e007d[_0xf98f31(0x398,'krE4')](_0x2fbe9d[_0xf98f31(0x23d,'yQjw')](_0xe64560,0x1)),_0x3fe2cb=_0x5561fe[_0xf98f31(0x254,')XI1')](_0x2fbe9d['MTSjg'](_0x2befde,0x2)),_0x2cde3b+=_0x587781[_0xf98f31(0x1cb,'TJ(G')](_0x2fbe9d[_0xf98f31(0x3b1,'yQjw')](_0x2fbe9d['tGTZQ'](_0x2fbe9d['WsAtT'](_0x402f4d,0xf),0xc)|_0x2fbe9d[_0xf98f31(0x1c4,'4tnJ')](_0x104f66&0x3f,0x6),_0x2fbe9d[_0xf98f31(0x276,'c*za')](_0x4af2ee,0x3f))),_0x5eaea5+=0x3);}else var _0x161d8e=_0x2fbe9d['GOaGT'](_0x2fbe9d[_0xf98f31(0x38a,'SAV5')](_0x2fbe9d[_0xf98f31(0x337,'M17I')],_0x2fbe9d[_0xf98f31(0x16f,'2lMB')](prefixInteger,parseInt(_0x94f61),0x2)),'');}return _0x2fbe9d[_0xf98f31(0x39f,'3Jbe')](_0x56f269,0x0)&&(_0x161d8e=_0x2fbe9d['MQLwr']('',_0x2fbe9d[_0xf98f31(0x2e3,'TJ(G')](prefixInteger,parseInt(_0x56f269),0x2))+':'+_0x161d8e),_0x2fbe9d['vcnrQ'](_0xd24f0e,0x0)&&(_0x161d8e=''+prefixInteger(_0x2fbe9d['nSVqX'](parseInt,_0xd24f0e),0x2)+':'+_0x161d8e),_0x161d8e;}function prefixInteger(_0x41af37,_0xaf811e){var _0x400ec6=_0x339739,_0x4d3edb={'dPpXO':function(_0x3ae25f,_0x29fc76){return _0x3ae25f+_0x29fc76;},'vQtLc':function(_0x4de03d,_0x14ae62){return _0x4de03d(_0x14ae62);}};return _0x4d3edb['dPpXO'](_0x4d3edb[_0x400ec6(0x180,'cN72')](Array,_0xaf811e)['join'](0x0),_0x41af37)['slice'](-_0xaf811e);}function requestApi(){var _0x5c5325=_0x339739,_0x1d1ad8={'imAOF':function(_0x227bfe,_0x2ce776){return _0x227bfe!==_0x2ce776;},'MNIkG':_0x5c5325(0x32f,'4tnJ'),'VVbUv':_0x5c5325(0x2a7,']a%W'),'YRWmb':function(_0x4ba896){return _0x4ba896();},'jxdbb':function(_0x350e9a,_0x5957e2){return _0x350e9a(_0x5957e2);},'ObSWC':_0x5c5325(0x2fd,'5C)4'),'KGBBz':_0x5c5325(0x30b,'4tnJ'),'rMKJU':'vid'};$[_0x5c5325(0x259,'SAV5')](_0x1d1ad8['KGBBz'],{'vid':_0x1d1ad8['jxdbb'](getQueryString,_0x1d1ad8[_0x5c5325(0x37d,'a$y%')])},function(_0x2bad82){var _0x1f0468=_0x5c5325;!tools[_0x1f0468(0x17d,'Xv$n')](_0x2bad82)&&_0x2bad82['code']==0xc8?_0x1d1ad8['imAOF'](_0x1d1ad8[_0x1f0468(0x395,'nChX')],_0x1d1ad8[_0x1f0468(0x1ac,'o&NS')])?(_0x1d1ad8[_0x1f0468(0x1f5,'3OUF')](loadSuccess),_0x1d1ad8['jxdbb'](playerManager,_0x2bad82['data'])):_0x368f48['set'](_0x5ec893,_0x392e06['floor'](_0x49591e[_0x1f0468(0x2b4,'&($Q')]),0x1):loadError(tools[_0x1f0468(0x247,'3OUF')](_0x2bad82[_0x1f0468(0x356,'#xEX')])?_0x1d1ad8['ObSWC']:_0x2bad82[_0x1f0468(0x25e,'r79v')]);},'json');}$(document)['ready'](function(){var _0x1c76e2=_0x339739,_0x3994df={'xzzhr':function(_0x158a11,_0x5981a0){return _0x158a11===_0x5981a0;},'xZOhf':_0x1c76e2(0x26f,'a$y%'),'zPCoc':function(_0x576982){return _0x576982();},'abTUG':function(_0xa4383a,_0x117245){return _0xa4383a(_0x117245);},'rvSbJ':_0x1c76e2(0x2d3,'&($Q')};_0x3994df[_0x1c76e2(0x348,'SAV5')]($,_0x3994df[_0x1c76e2(0x227,'3Jbe')])['click'](function(){var _0x18db68=_0x1c76e2;_0x3994df[_0x18db68(0x30f,'SAV5')](_0x3994df['xZOhf'],_0x18db68(0x3c1,'[hIY'))?(_0x3994df[_0x18db68(0x367,'5C)4')](loadStart),requestApi()):this[_0x18db68(0x2bc,'&($Q')](_0x3dd680,0x1,-0x1);});});function playerManager(_0x3da47f){var _0x5c7f5a=_0x339739,_0x19fcd5={'VKQgw':function(_0x4f06e5,_0x4a626e){return _0x4f06e5==_0x4a626e;},'guRnB':_0x5c7f5a(0x399,'krE4'),'RfpSZ':_0x5c7f5a(0x38d,'Y2nL'),'mRvRi':function(_0x4b7a4a,_0x4fca4b){return _0x4b7a4a(_0x4fca4b);},'XhRbF':function(_0x1581eb,_0x2d7b8e){return _0x1581eb===_0x2d7b8e;},'VBHWR':_0x5c7f5a(0x346,'2lMB')};if(_0x19fcd5[_0x5c7f5a(0x3b9,'4tnJ')](_0x3da47f[_0x5c7f5a(0x313,'mM4f')],0x1))_0x3da47f[_0x19fcd5[_0x5c7f5a(0x197,'r79v')]]=Decode1[_0x5c7f5a(0x323,'CO*Q')](_0x3da47f['url']);else _0x19fcd5[_0x5c7f5a(0x1e2,'yQjw')](_0x3da47f[_0x5c7f5a(0x28b,'K2Lz')],0x2)&&(_0x3da47f[_0x19fcd5[_0x5c7f5a(0x353,'3Jbe')]]=Decode2['get'](_0x3da47f[_0x19fcd5['guRnB']]));tools['isEmpty'](_0x3da47f[_0x19fcd5['RfpSZ']])&&(_0x3da47f['poster']=parent['player_aaaa']['vod_pic']);if(_0x19fcd5[_0x5c7f5a(0x1c7,'a$y%')](_0x3da47f[_0x5c7f5a(0x2eb,'#GtN')],'h5'))_0x19fcd5[_0x5c7f5a(0x273,'mM4f')](loadPlayerH5,_0x3da47f);else{if(_0x19fcd5['XhRbF'](_0x5c7f5a(0x27d,'4tnJ'),_0x19fcd5[_0x5c7f5a(0x2a1,'TJ(G')]))loadPlayerArt(_0x3da47f);else return this[_0x5c7f5a(0x36c,'yQjw')](_0xea60f7);}}var Decode1={'get':function(_0xf14a0){var _0x2cfed0=_0x339739;return this[_0x2cfed0(0x1ae,'Mocd')](_0xf14a0);},'Base64':function(){var _0xd33c30=_0x339739,_0x452494={'YWpDw':function(_0x4ec9a6,_0x174801){return _0x4ec9a6<_0x174801;},'Jakkg':function(_0xf2574f,_0x2a5c6d){return _0xf2574f<<_0x2a5c6d;},'aVQnL':function(_0x47732a,_0x13d2df){return _0x47732a&_0x13d2df;},'eZtDn':function(_0x2fd8e8,_0x1bd737){return _0x2fd8e8>>_0x1bd737;},'nKTce':function(_0xa28a03,_0xf3950e){return _0xa28a03(_0xf3950e);},'qTRdp':function(_0x128b39,_0x5f5a63){return _0x128b39+_0x5f5a63;},'zABCs':function(_0x331214,_0x216528){return _0x331214+_0x216528;},'xBUll':function(_0x349c12,_0x5f23b5){return _0x349c12&_0x5f23b5;},'EvqeG':function(_0x42da55,_0x1239c6){return _0x42da55|_0x1239c6;},'VTnSJ':function(_0x44dd07,_0x1bca3a){return _0x44dd07<<_0x1bca3a;},'MDQnk':function(_0x4f720d,_0x5738af){return _0x4f720d>>_0x5738af;},'ExEkE':function(_0x3b77c4,_0x1baad6){return _0x3b77c4(_0x1baad6);},'DtECG':'6|7|1|2|0|3|5|8|4','yiycJ':function(_0x22b948,_0x3518f8){return _0x22b948<<_0x3518f8;},'gndAR':function(_0x5b92c6,_0x1fe4e4){return _0x5b92c6|_0x1fe4e4;},'CGtcQ':function(_0x440fb2,_0x2e62b2){return _0x440fb2&_0x2e62b2;},'PFCGr':function(_0x22e7f8,_0x34f6c7){return _0x22e7f8|_0x34f6c7;},'XKqIV':function(_0x46d6a3,_0x1ec81b){return _0x46d6a3!=_0x1ec81b;},'iNNSG':function(_0x18196c,_0x2264bf){return _0x18196c===_0x2264bf;},'cQmZw':'FsjaI','CufZD':_0xd33c30(0x185,'nChX'),'BqRZe':function(_0x431235,_0x2a8a20){return _0x431235+_0x2a8a20;},'pfcgp':_0xd33c30(0x382,'b!%2'),'PGXhf':function(_0x48ddaf,_0x152648){return _0x48ddaf+_0x152648;},'aYpSp':_0xd33c30(0x2bb,'I4#d'),'DzwLE':function(_0xbd6ba0,_0x351dec){return _0xbd6ba0|_0x351dec;},'qyPxj':function(_0x4006c7,_0x3455d2){return _0x4006c7<<_0x3455d2;},'bpxZw':function(_0x12768a,_0x37e732){return _0x12768a>>_0x37e732;},'CNUdI':function(_0x471d76,_0x28f31f){return _0x471d76!=_0x28f31f;},'jnIIo':function(_0x57ffec,_0x46a90e){return _0x57ffec+_0x46a90e;},'BBMQb':function(_0x1b7153,_0x2ac402){return _0x1b7153!==_0x2ac402;},'CJwXA':_0xd33c30(0x35e,')XI1'),'PQDnU':function(_0x7ac27e,_0x36109e){return _0x7ac27e<_0x36109e;},'HartI':_0xd33c30(0x2dd,'Tsm9'),'kbjIi':function(_0x31e0c0,_0x318826){return _0x31e0c0>_0x318826;},'UchsC':function(_0x374e6b,_0x2b0eb6){return _0x374e6b>>_0x2b0eb6;},'eFFDX':function(_0x46e237,_0x3fe036){return _0x46e237!==_0x3fe036;},'bApRp':_0xd33c30(0x1f2,'SotE'),'zzQbE':_0xd33c30(0x179,'I4#d'),'IQNat':function(_0x3f7556,_0x3668a0){return _0x3f7556|_0x3668a0;},'KCcpT':function(_0x272a3c,_0x5c5d5c){return _0x272a3c&_0x5c5d5c;},'Ojwnk':function(_0x905305,_0x256745){return _0x905305|_0x256745;},'zVwkD':'#loading','wllwt':function(_0x6a945,_0x333f12){return _0x6a945(_0x333f12);},'JQuPx':'3|5|4|6|0|2|1','BgQpx':function(_0x28ba71,_0x22d19d){return _0x28ba71<_0x22d19d;},'toBIb':function(_0x3c5095,_0x34a133){return _0x3c5095%_0x34a133;},'ZGnfe':function(_0x393415,_0x262b46){return _0x393415^_0x262b46;},'Eihym':function(_0x4d1131,_0x48bfa7){return _0x4d1131===_0x48bfa7;},'CKLOD':_0xd33c30(0x2f5,'kN[D'),'VZkTK':_0xd33c30(0x1ef,'r79v'),'uKgUE':_0xd33c30(0x1c3,'mM4f'),'OIBRk':function(_0x5edfad,_0x33a439){return _0x5edfad===_0x33a439;},'NChdY':_0xd33c30(0x2b7,'RMZI'),'CMQJi':function(_0x319897,_0x531dd9){return _0x319897+_0x531dd9;},'IgFnk':function(_0x1c8bd9,_0x4cf449){return _0x1c8bd9|_0x4cf449;},'GcFWV':function(_0x41fda5,_0x1a68c9){return _0x41fda5&_0x1a68c9;},'yXnph':function(_0x38233b,_0xcd7c25){return _0x38233b===_0xcd7c25;},'EFRYi':_0xd33c30(0x383,'Xv$n'),'QMfEt':function(_0x1525b5,_0x819eac){return _0x1525b5|_0x819eac;},'AXzHW':function(_0x7f5c11,_0x30324b){return _0x7f5c11<<_0x30324b;}};_keyStr='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=',this['encode']=function(_0x1e73a6){var _0x273831=_0xd33c30,_0x479363='3|0|2|5|1|4'['split']('|'),_0x548c73=0x0;while(!![]){switch(_0x479363[_0x548c73++]){case'0':var _0x41d173,_0x673116,_0x2a8380,_0x297b74,_0x92ccbe,_0x2ec83a,_0x1f48bc;continue;case'1':while(_0x452494[_0x273831(0x3b7,'5C)4')](_0x5a2447,_0x1e73a6[_0x273831(0x209,'r79v')])){var _0x69c36f=_0x273831(0x19f,'X#Qc')[_0x273831(0x370,'GDH(')]('|'),_0x337755=0x0;while(!![]){switch(_0x69c36f[_0x337755++]){case'0':_0x92ccbe=_0x452494[_0x273831(0x31d,'$YLu')](_0x452494[_0x273831(0x32a,')XI1')](_0x41d173,0x3),0x4)|_0x452494[_0x273831(0x2ca,'&($Q')](_0x673116,0x4);continue;case'1':if(isNaN(_0x673116))_0x2ec83a=_0x1f48bc=0x40;else _0x452494[_0x273831(0x1eb,'0qaf')](isNaN,_0x2a8380)&&(_0x1f48bc=0x40);continue;case'2':_0x2a8380=_0x1e73a6[_0x273831(0x37f,'nChX')](_0x5a2447++);continue;case'3':_0x41d173=_0x1e73a6[_0x273831(0x1e9,'TJ(G')](_0x5a2447++);continue;case'4':_0x673116=_0x1e73a6[_0x273831(0x398,'krE4')](_0x5a2447++);continue;case'5':_0x297b74=_0x452494[_0x273831(0x381,'cN72')](_0x41d173,0x2);continue;case'6':_0x307bcf=_0x452494[_0x273831(0x291,'p]sR')](_0x452494[_0x273831(0x2ff,'cnWm')](_0x452494[_0x273831(0x181,'#GtN')](_0x307bcf,_keyStr[_0x273831(0x2df,'p]sR')](_0x297b74))+_keyStr[_0x273831(0x243,'Mocd')](_0x92ccbe),_keyStr[_0x273831(0x347,'opRX')](_0x2ec83a)),_keyStr[_0x273831(0x20e,'c*za')](_0x1f48bc));continue;case'7':_0x1f48bc=_0x452494[_0x273831(0x244,'[hIY')](_0x2a8380,0x3f);continue;case'8':_0x2ec83a=_0x452494[_0x273831(0x261,'4tnJ')](_0x452494[_0x273831(0x299,'r79v')](_0x452494[_0x273831(0x304,'bmXV')](_0x673116,0xf),0x2),_0x452494['MDQnk'](_0x2a8380,0x6));continue;}break;}}continue;case'2':var _0x5a2447=0x0;continue;case'3':var _0x307bcf='';continue;case'4':return _0x307bcf;case'5':_0x1e73a6=_0x452494['ExEkE'](_utf8_encode,_0x1e73a6);continue;}break;}},this[_0xd33c30(0x366,'CO*Q')]=function(_0x15c56e){var _0x1532ef=_0xd33c30,_0x3e8ee6=_0x452494[_0x1532ef(0x16e,'#GtN')]['split']('|'),_0x345a99=0x0;while(!![]){switch(_0x3e8ee6[_0x345a99++]){case'0':var _0x38718c=0x0;continue;case'1':var _0x1aff32,_0x141824,_0xf0ee36;continue;case'2':var _0x4accbb,_0x41f3ce,_0x1c32cd,_0xd7bbe8;continue;case'3':_0x15c56e=_0x15c56e['replace'](/[^A-Za-z0-9\+\/\=]/g,'');continue;case'4':return _0x402b4a;case'5':while(_0x38718c<_0x15c56e[_0x1532ef(0x3c4,'bmXV')]){_0x4accbb=_keyStr[_0x1532ef(0x28f,'aKV6')](_0x15c56e['charAt'](_0x38718c++)),_0x41f3ce=_keyStr[_0x1532ef(0x190,'cnWm')](_0x15c56e[_0x1532ef(0x23b,'K2Lz')](_0x38718c++)),_0x1c32cd=_keyStr[_0x1532ef(0x28e,'3Jbe')](_0x15c56e[_0x1532ef(0x2bf,'kN[D')](_0x38718c++)),_0xd7bbe8=_keyStr[_0x1532ef(0x182,'krE4')](_0x15c56e['charAt'](_0x38718c++)),_0x1aff32=_0x452494[_0x1532ef(0x35d,'nChX')](_0x4accbb,0x2)|_0x452494[_0x1532ef(0x393,'M17I')](_0x41f3ce,0x4),_0x141824=_0x452494['gndAR'](_0x452494[_0x1532ef(0x333,'SAV5')](_0x452494[_0x1532ef(0x29a,'a*nW')](_0x41f3ce,0xf),0x4),_0x452494[_0x1532ef(0x2dc,'Tsm9')](_0x1c32cd,0x2)),_0xf0ee36=_0x452494[_0x1532ef(0x270,'Xv$n')](_0x452494[_0x1532ef(0x2c6,'iqtw')](_0x1c32cd,0x3)<<0x6,_0xd7bbe8),_0x402b4a=_0x402b4a+String[_0x1532ef(0x296,'b!%2')](_0x1aff32);if(_0x452494[_0x1532ef(0x233,'Tsm9')](_0x1c32cd,0x40)){if(_0x452494[_0x1532ef(0x24e,'iqtw')](_0x452494[_0x1532ef(0x328,'cEfB')],_0x452494['CufZD']))var _0xa60f0c=_0x2f3342['rMLeV'](_0x2f3342[_0x1532ef(0x298,'zU]R')]+_0x2f3342['JmkyD'](_0x536eba,_0x2f3342['PRnDS'](_0x5522a2,_0x24792f),0x2),'');else _0x402b4a=_0x402b4a+String[_0x1532ef(0x1a6,'r79v')](_0x141824);}_0x452494[_0x1532ef(0x1cc,']a%W')](_0xd7bbe8,0x40)&&(_0x402b4a=_0x452494[_0x1532ef(0x232,'M17I')](_0x402b4a,String[_0x1532ef(0x1be,'4tnJ')](_0xf0ee36)));}continue;case'6':var _0x2f3342={'rMLeV':function(_0x54a4f0,_0x591df4){return _0x452494['BqRZe'](_0x54a4f0,_0x591df4);},'KxYwR':_0x452494['pfcgp'],'JmkyD':function(_0x1fb318,_0x41b1a6,_0x2031e6){return _0x1fb318(_0x41b1a6,_0x2031e6);},'PRnDS':function(_0x3b47b7,_0x4a2013){var _0x1bb2d1=_0x1532ef;return _0x452494[_0x1bb2d1(0x211,'RMZI')](_0x3b47b7,_0x4a2013);}};continue;case'7':var _0x402b4a='';continue;case'8':_0x402b4a=_utf8_decode(_0x402b4a);continue;}break;}},_utf8_encode=function(_0x2cadd3){var _0x390599=_0xd33c30,_0x198a27={'GBibX':function(_0x338407,_0x4dafbd){return _0x452494['PGXhf'](_0x338407,_0x4dafbd);},'GDhVm':function(_0x1c282f,_0x1e94af){var _0x30e2f3=_0xc8b6;return _0x452494[_0x30e2f3(0x2f2,'b!%2')](_0x1c282f,_0x1e94af);},'FDjvQ':_0x452494[_0x390599(0x1f7,'#xEX')],'FTyUQ':_0x390599(0x2cf,'RMZI'),'SjRUy':function(_0x5644b5,_0x1dd352){return _0x452494['DzwLE'](_0x5644b5,_0x1dd352);},'vdmoe':function(_0xfbd400,_0x307dd4){var _0x487bea=_0x390599;return _0x452494[_0x487bea(0x397,'iqtw')](_0xfbd400,_0x307dd4);},'OAYjA':function(_0x2fc50f,_0x49aaeb){return _0x452494['gndAR'](_0x2fc50f,_0x49aaeb);},'SxVVT':function(_0x3ef90f,_0x1d7e8e){return _0x3ef90f&_0x1d7e8e;},'hNIiV':function(_0x501e49,_0x2ed778){var _0x467739=_0x390599;return _0x452494[_0x467739(0x2bd,'cnWm')](_0x501e49,_0x2ed778);},'GqQNZ':function(_0x28622a,_0x1e24d0){return _0x452494['CNUdI'](_0x28622a,_0x1e24d0);},'aBGor':function(_0x35588a,_0x2ada69){var _0x249106=_0x390599;return _0x452494[_0x249106(0x2ad,'Xv$n')](_0x35588a,_0x2ada69);}};if(_0x452494[_0x390599(0x25b,'a*nW')](_0x390599(0x1d2,'c*za'),_0x390599(0x3ab,'^yKU'))){_0x2cadd3=_0x2cadd3['replace'](/\r\n/g,'\x0a');var _0x12d4b0='';for(var _0x1e1377=0x0;_0x1e1377<_0x2cadd3['length'];_0x1e1377++){if(_0x452494[_0x390599(0x3b8,']a%W')](_0x390599(0x295,'Y2nL'),_0x452494[_0x390599(0x1db,'bmXV')]))_0x51edf9=_0x198a27['GBibX'](_0x1d0d1a,_0x42c2be[_0x390599(0x296,'b!%2')](_0x1f75c1));else{var _0x538d02=_0x2cadd3[_0x390599(0x290,'cnWm')](_0x1e1377);if(_0x452494[_0x390599(0x3a6,'aKV6')](_0x538d02,0x80))_0x390599(0x24f,'cEfB')===_0x452494['HartI']?_0x4566f9+=_0x27e502[_0x397e2e['indexOf'](_0x42f89e)]:_0x12d4b0+=String[_0x390599(0x26b,'o&NS')](_0x538d02);else _0x452494['kbjIi'](_0x538d02,0x7f)&&_0x538d02<0x800?(_0x12d4b0+=String[_0x390599(0x1be,'4tnJ')](_0x452494[_0x390599(0x2cb,'^yKU')](_0x538d02,0x6)|0xc0),_0x12d4b0+=String[_0x390599(0x1b4,'Y2nL')](_0x452494['DzwLE'](_0x452494[_0x390599(0x21b,'yQjw')](_0x538d02,0x3f),0x80))):_0x452494[_0x390599(0x39c,'0qaf')](_0x452494[_0x390599(0x2b0,'a$y%')],_0x452494[_0x390599(0x22c,'hv3k')])?(_0x12d4b0+=String[_0x390599(0x23a,'a$y%')](_0x452494[_0x390599(0x1fb,'nChX')](_0x538d02,0xc)|0xe0),_0x12d4b0+=String[_0x390599(0x343,'5C)4')](_0x452494['IQNat'](_0x452494[_0x390599(0x21d,'nChX')](_0x452494['bpxZw'](_0x538d02,0x6),0x3f),0x80)),_0x12d4b0+=String['fromCharCode'](_0x452494[_0x390599(0x2f1,'SAV5')](_0x452494[_0x390599(0x378,']a%W')](_0x538d02,0x3f),0x80))):(_0x17f1a3[_0x390599(0x396,'r79v')][_0x390599(0x3a4,'mM4f')]=_0x1f9ac3,_0x198a27['GDhVm'](_0x2ff6f5,_0x198a27['FDjvQ'])[_0x390599(0x18a,'nChX')](_0x198a27[_0x390599(0x19a,'qua&')]));}}return _0x12d4b0;}else{var _0xe8680d=_0x390599(0x177,'Y2nL')[_0x390599(0x1e4,'o&NS')]('|'),_0x287b1e=0x0;while(!![]){switch(_0xe8680d[_0x287b1e++]){case'0':_0x42bfba=_0x198a27[_0x390599(0x35f,'[hIY')](_0x3a7682,_0x2abc30[_0x390599(0x1cb,'TJ(G')](_0x4cace8));continue;case'1':_0x4d07cb=_0x46b301['indexOf'](_0x3436ca[_0x390599(0x3c8,'Xv$n')](_0x11157b++));continue;case'2':_0x4c6623=_0x198a27[_0x390599(0x2b3,'iqtw')](_0x198a27[_0x390599(0x1b8,'cEfB')](_0x5cc3cb&0x3,0x6),_0x28341e);continue;case'3':_0x4d316f=_0x268ee1<<0x2|_0x511f54>>0x4;continue;case'4':_0x2e38bd=_0x198a27[_0x390599(0x342,']a%W')](_0x198a27[_0x390599(0x1ad,'qua&')](_0x198a27[_0x390599(0x28c,'#xEX')](_0x449241,0xf),0x4),_0x198a27[_0x390599(0x2c5,'3OUF')](_0x3fde19,0x2));continue;case'5':_0x19eb2c=_0x157382['indexOf'](_0x1077e1['charAt'](_0x2537c9++));continue;case'6':_0x1da9cd=_0x5e2be3[_0x390599(0x1f6,'iqtw')](_0x4e67e0['charAt'](_0x1a98ff++));continue;case'7':_0x2718c!=0x40&&(_0x423d10=_0x34dedd+_0x397d24[_0x390599(0x36f,'a*nW')](_0x24b9c4));continue;case'8':_0x198a27[_0x390599(0x2aa,'K2Lz')](_0x34d19b,0x40)&&(_0x48f78e=_0x198a27[_0x390599(0x3bf,']a%W')](_0x3b2049,_0x29be22[_0x390599(0x1a6,'r79v')](_0x1705aa)));continue;case'9':_0x4206ac=_0x210aaf[_0x390599(0x18e,'kN[D')](_0x13c92f[_0x390599(0x1a3,'a$y%')](_0x315eb3++));continue;}break;}}},_utf8_decode=function(_0x3da3f5){var _0x290824=_0xd33c30,_0x7ad907={'xFtWj':_0x452494[_0x290824(0x2b8,'&($Q')],'RlQSi':function(_0x4ac6d5,_0x502a17){var _0x6c1f4d=_0x290824;return _0x452494[_0x6c1f4d(0x1a5,'GDH(')](_0x4ac6d5,_0x502a17);},'lyJTw':_0x290824(0x311,'nChX'),'wUOhE':_0x452494['JQuPx'],'NIJBK':function(_0x5bc2ce,_0x23a735){var _0x562766=_0x290824;return _0x452494[_0x562766(0x196,'r79v')](_0x5bc2ce,_0x23a735);},'NPSjw':function(_0x14411a,_0x3b401b){var _0xaccc82=_0x290824;return _0x452494[_0xaccc82(0x2f8,'opRX')](_0x14411a,_0x3b401b);},'sweMA':function(_0x2f47de,_0x121491){var _0x398ed3=_0x290824;return _0x452494[_0x398ed3(0x266,'Mocd')](_0x2f47de,_0x121491);},'MgNlr':_0x290824(0x3b5,'iqtw'),'eWuzH':function(_0x8a8efe,_0x134534){var _0x18ee10=_0x290824;return _0x452494[_0x18ee10(0x2e7,'yQjw')](_0x8a8efe,_0x134534);}};if(_0x452494['Eihym'](_0x290824(0x2ea,'I4#d'),_0x452494[_0x290824(0x344,'r79v')]))_0x5db38c(_0x290824(0x191,'^yKU'))[_0x290824(0x3cc,'nChX')](),_0x2b99a8(_0x7ad907[_0x290824(0x361,'qua&')])[_0x290824(0x2f7,'r79v')](),_0x7ad907['RlQSi'](_0x2e0466,_0x7ad907['lyJTw'])[_0x290824(0x2fe,'#xEX')]();else{var _0x18c947=_0x452494[_0x290824(0x2e0,'K2Lz')]['split']('|'),_0x4078f1=0x0;while(!![]){switch(_0x18c947[_0x4078f1++]){case'0':var _0x56f36d=0x0;continue;case'1':while(_0x452494['BgQpx'](_0x56f36d,_0x3da3f5[_0x290824(0x278,'hv3k')])){if(_0x452494[_0x290824(0x1dc,'[hIY')](_0x452494[_0x290824(0x310,'a*nW')],_0x452494[_0x290824(0x33c,'SAV5')]))_0x9b94b8=_0x211763+_0x5ae28e['fromCharCode'](_0x9abfff);else{_0x548c55=_0x3da3f5['charCodeAt'](_0x56f36d);if(_0x548c55<0x80){if(_0x452494[_0x290824(0x213,'Tsm9')](_0x452494['NChdY'],_0x452494[_0x290824(0x17f,'kN[D')]))_0x315aeb+=String[_0x290824(0x2e9,'2lMB')](_0x548c55),_0x56f36d++;else{var _0x4b0e5a=_0x7ad907[_0x290824(0x3a8,'p]sR')][_0x290824(0x217,'a$y%')]('|'),_0x2dde44=0x0;while(!![]){switch(_0x4b0e5a[_0x2dde44++]){case'0':_0x2da47c='';continue;case'1':return _0x1e863b['decode'](_0x4598f6);case'2':for(_0x38b3a6=0x0;_0x7ad907[_0x290824(0x22e,'RMZI')](_0x31d888,_0x77b3b9['length']);_0xd55b8f++){_0x1ef040=_0x7ad907[_0x290824(0x3a7,'I4#d')](_0x5d413c,_0x2e2f7a),_0x201723+=_0x3f01d7['fromCharCode'](_0x7ad907['sweMA'](_0x8ede22['charCodeAt'](_0x46dad4),_0x29d338[_0x290824(0x3b3,'SotE')](_0x48326c)));}continue;case'3':var _0x1e863b=new this[(_0x290824(0x34a,'kN[D'))]();continue;case'4':_0x241440=_0x1e863b[_0x290824(0x2ee,'4tnJ')](_0x9a1e82);continue;case'5':_0x4c49b5=_0x7ad907[_0x290824(0x335,'b!%2')](_0x517edc,_0x7ad907['MgNlr']);continue;case'6':_0x2ebeb8=_0x36fba3[_0x290824(0x1cf,'a*nW')];continue;}break;}}}else{if(_0x452494[_0x290824(0x360,'mM4f')](_0x548c55,0xbf)&&_0x452494[_0x290824(0x262,'#xEX')](_0x548c55,0xe0))c2=_0x3da3f5[_0x290824(0x30a,'o&NS')](_0x452494[_0x290824(0x2d1,'&($Q')](_0x56f36d,0x1)),_0x315aeb+=String['fromCharCode'](_0x452494[_0x290824(0x1e0,'^yKU')](_0x452494['qyPxj'](_0x452494[_0x290824(0x2ce,'Xv$n')](_0x548c55,0x1f),0x6),_0x452494[_0x290824(0x3b0,'nChX')](c2,0x3f))),_0x56f36d+=0x2;else{if(_0x452494[_0x290824(0x285,'bmXV')](_0x452494[_0x290824(0x32b,'5C)4')],_0x290824(0x2da,'krE4')))c2=_0x3da3f5[_0x290824(0x1ec,'aKV6')](_0x452494[_0x290824(0x1d3,'X#Qc')](_0x56f36d,0x1)),c3=_0x3da3f5['charCodeAt'](_0x56f36d+0x2),_0x315aeb+=String[_0x290824(0x303,'0qaf')](_0x452494[_0x290824(0x28a,'SAV5')](_0x452494[_0x290824(0x351,'aKV6')]((_0x548c55&0xf)<<0xc,_0x452494[_0x290824(0x359,'3Jbe')](c2&0x3f,0x6)),c3&0x3f)),_0x56f36d+=0x3;else{var _0x4bc02c=new _0x21ea31(_0x7ad907['eWuzH'](_0x290824(0x1ee,'krE4')+_0x50a11e,_0x290824(0x271,'a$y%')),'i'),_0x283ba7=_0xd90138[_0x290824(0x379,'^yKU')][_0x290824(0x331,'4tnJ')]['substr'](0x1)[_0x290824(0x22d,'0qaf')](_0x4bc02c);if(_0x283ba7!=null)return _0xc5d01c(_0x283ba7[0x2]);return null;}}}}}continue;case'2':var _0x548c55=c1=c2=0x0;continue;case'3':return _0x315aeb;case'4':var _0x315aeb='';continue;}break;}}};},'sign':function(_0x48f2e9){var _0xaf96b3=_0x339739,_0x4e9022={'iIXjU':_0xaf96b3(0x239,'0qaf'),'giTUV':function(_0x3887d0,_0x100e5c){return _0x3887d0<_0x100e5c;},'xAeNA':function(_0x54c047,_0x55f6e8){return _0x54c047==_0x55f6e8;},'CHHMy':function(_0x4d8e1d,_0x480ca8){return _0x4d8e1d+_0x480ca8;},'txHCc':function(_0x23554a,_0x57144a){return _0x23554a==_0x57144a;},'IecIc':function(_0xb8b058,_0x27e5ea){return _0xb8b058==_0x27e5ea;},'eNiYm':function(_0x15c3ce,_0x4ee649){return _0x15c3ce==_0x4ee649;},'naHiJ':function(_0x1852bc,_0x311f77){return _0x1852bc==_0x311f77;},'XmPSO':function(_0x324237,_0x15faf8){return _0x324237!==_0x15faf8;},'GQMmh':_0xaf96b3(0x29f,'#xEX'),'RwaYo':_0xaf96b3(0x39b,'qua&'),'eVxQd':function(_0x3bf03c,_0x2f67f0){return _0x3bf03c+_0x2f67f0;}},_0x505fdc=new this[(_0xaf96b3(0x1de,'bmXV'))](),_0x48f2e9=this[_0xaf96b3(0x39d,'&($Q')](_0x48f2e9),_0x2eb093=_0x48f2e9[_0xaf96b3(0x36e,'^yKU')]('/'),_0x4ca268='';for(var _0x5e5ade=0x0;_0x4e9022['giTUV'](_0x5e5ade,_0x2eb093['length']);_0x5e5ade++){var _0x8be054=_0x4e9022[_0xaf96b3(0x3c5,'TJ(G')](_0x5e5ade+0x1,_0x2eb093[_0xaf96b3(0x307,'$YLu')])?'':'/';if(_0x4e9022[_0xaf96b3(0x206,'4tnJ')](_0x5e5ade,0x0)||_0x4e9022['naHiJ'](_0x5e5ade,0x1)){}else{if(_0x4e9022[_0xaf96b3(0x255,'#xEX')](_0x4e9022[_0xaf96b3(0x2f4,'5C)4')],_0x4e9022['RwaYo']))_0x4ca268+=_0x4e9022[_0xaf96b3(0x2a9,'[hIY')](_0x2eb093[_0x5e5ade],_0x8be054);else{var _0x150a7c=_0x4e9022[_0xaf96b3(0x34d,'krE4')][_0xaf96b3(0x202,'aKV6')]('|'),_0x4bee58=0x0;while(!![]){switch(_0x150a7c[_0x4bee58++]){case'0':var _0x5e7c3a=_0x147ea2[_0xaf96b3(0x2b5,'mM4f')]('/');continue;case'1':for(var _0x557afc=0x0;_0x4e9022[_0xaf96b3(0x3c3,'TJ(G')](_0x557afc,_0x5e7c3a[_0xaf96b3(0x1bd,'p]sR')]);_0x557afc++){var _0x38f6c2=_0x4e9022[_0xaf96b3(0x2a6,'kN[D')](_0x4e9022[_0xaf96b3(0x249,'b!%2')](_0x557afc,0x1),_0x5e7c3a[_0xaf96b3(0x265,'GDH(')])?'':'/';if(_0x4e9022['xAeNA'](_0x557afc,0x0)||_0x4e9022[_0xaf96b3(0x22b,'X#Qc')](_0x557afc,0x1)){}else _0x166945+=_0x4e9022['CHHMy'](_0x5e7c3a[_0x557afc],_0x38f6c2);}continue;case'2':var _0x5096fa=new this[(_0xaf96b3(0x336,'o&NS'))]();continue;case'3':return _0x3495cb;case'4':var _0x166945='';continue;case'5':var _0x147ea2=this['customStrDecode'](_0x147ea2);continue;case'6':var _0x27b36e=_0x5096fa[_0xaf96b3(0x1f3,'iqtw')](_0x166945);continue;case'7':var _0x3495cb=this[_0xaf96b3(0x200,'2lMB')](_0x1cb707[_0xaf96b3(0x1b6,'kN[D')](_0x5096fa[_0xaf96b3(0x366,'CO*Q')](_0x5e7c3a[0x1])),_0x12ee3d[_0xaf96b3(0x349,'SotE')](_0x5096fa[_0xaf96b3(0x305,'a$y%')](_0x5e7c3a[0x0])),_0x27b36e);continue;}break;}}}}var _0x4a3f8d=_0x505fdc['decode'](_0x4ca268),_0x5c747a=this[_0xaf96b3(0x23c,'0qaf')](JSON[_0xaf96b3(0x1fa,']a%W')](_0x505fdc['decode'](_0x2eb093[0x1])),JSON[_0xaf96b3(0x1bb,'a*nW')](_0x505fdc[_0xaf96b3(0x1d9,'zU]R')](_0x2eb093[0x0])),_0x4a3f8d);return _0x5c747a;},'indexOfVal':function(_0x79db3,_0xc5406f){var _0x36b76f=_0x339739,_0x485995={'RCKJz':_0x36b76f(0x340,'Mocd'),'ZBNgi':function(_0xca8417,_0x4bc64a){return _0xca8417!==_0x4bc64a;},'UJkbL':_0x36b76f(0x33b,'kN[D')};for(var _0x45b143=0x0;_0x45b143<_0x79db3[_0x36b76f(0x1dd,'RMZI')];_0x45b143++){if(_0x485995[_0x36b76f(0x3af,'5C)4')](_0x485995[_0x36b76f(0x1c5,'Tsm9')],_0x485995[_0x36b76f(0x17a,'#xEX')]))_0x232dcb[_0x485995[_0x36b76f(0x3a0,'SAV5')]]=_0x43e23b['get'](_0x3a15ef[_0x485995[_0x36b76f(0x1f0,'&($Q')]]);else{if(_0xc5406f===_0x79db3[_0x45b143])return!![];}}return![];},'customStrDecode':function(_0x8949e){var _0x56fa2a=_0x339739,_0xa67f00={'pyilF':_0x56fa2a(0x237,'CO*Q'),'DNDLn':'PXhw7UT1B0a9kQDKZsjIASmOezxYG4CHo5Jyfg2b8FLpEvRr3WtVnlqMidu6cN','QATiX':function(_0x258ab6,_0x82186c){return _0x258ab6+_0x82186c;},'DdGHf':function(_0x477a35,_0x4af8ed){return _0x477a35(_0x4af8ed);},'QRpQk':'test','omTYa':function(_0x54673b,_0x4d41e2){return _0x54673b<_0x4d41e2;},'hWdxG':_0x56fa2a(0x22a,'p]sR')},_0x498e5c=new this[(_0x56fa2a(0x1de,'bmXV'))]();key=_0xa67f00[_0x56fa2a(0x230,'4tnJ')](md5,_0xa67f00['QRpQk']),_0x8949e=_0x498e5c[_0x56fa2a(0x17e,'b!%2')](_0x8949e),len=key[_0x56fa2a(0x3b6,'aKV6')],code='';for(i=0x0;_0xa67f00[_0x56fa2a(0x1d7,'p]sR')](i,_0x8949e['length']);i++){if('XGsCB'!==_0xa67f00[_0x56fa2a(0x2f3,'a$y%')])k=i%len,code+=String[_0x56fa2a(0x257,'mM4f')](_0x8949e['charCodeAt'](i)^key[_0x56fa2a(0x1d8,'kN[D')](k));else{var _0xd67a37=_0xa67f00[_0x56fa2a(0x228,'c*za')][_0x56fa2a(0x1a4,'2lMB')]('|'),_0x2cc12c=0x0;while(!![]){switch(_0xd67a37[_0x2cc12c++]){case'0':var _0x50fca9='';continue;case'1':var _0x33b850=_0xa67f00[_0x56fa2a(0x242,'0qaf')];continue;case'2':var _0x2933ae=_0x255cd6(_0x2933ae);continue;case'3':for(var _0x28d1f7=0x1;_0x28d1f7<_0x2933ae['length'];){var _0x11ec50=_0x33b850['indexOf'](_0x2933ae[_0x28d1f7]);if(_0x11ec50==-0x1)var _0x5945d6=_0x2933ae[_0x28d1f7];else var _0x5945d6=_0x33b850[_0xa67f00[_0x56fa2a(0x3ac,'p]sR')](_0x11ec50,0x3b)%0x3e];_0x50fca9+=_0x5945d6,_0x28d1f7=_0xa67f00['QATiX'](_0x28d1f7,0x3);}continue;case'4':return _0x50fca9;}break;}}}return _0x498e5c[_0x56fa2a(0x294,'o&NS')](code);},'deString':function(_0xd8c475,_0x37cb6d,_0x1fa32e){var _0xed846f=_0x339739,_0x20d2da={'TbTQV':_0xed846f(0x19c,'iqtw'),'MFAuc':function(_0x4e638c,_0x3f5787){return _0x4e638c!=_0x3f5787;},'dqEQK':function(_0x293049,_0x3ba8e6){return _0x293049<_0x3ba8e6;},'vnEdn':_0xed846f(0x3a5,'r79v'),'haUwh':_0xed846f(0x25a,'CO*Q')},_0x43ea41='',_0x27c107=_0xd8c475,_0x394a41=_0x37cb6d,_0x31c210=_0x1fa32e['split']('');for(var _0x27afa4=0x0;_0x20d2da[_0xed846f(0x2fb,')XI1')](_0x27afa4,_0x31c210[_0xed846f(0x1cf,'a*nW')]);_0x27afa4++){var _0x12ff1b=_0x31c210[_0x27afa4],_0x178392=/^[a-zA-Z]+$/[_0xed846f(0x238,'a*nW')](_0x12ff1b);if(_0x178392&&this[_0xed846f(0x345,'TJ(G')](_0x394a41,_0x12ff1b))_0x20d2da['vnEdn']===_0xed846f(0x281,'a*nW')?_0x43ea41+=_0x394a41[_0x27c107['indexOf'](_0x12ff1b)]:_0x1d346f(_0xed846f(0x35b,'cN72'))['addClass']('hide');else{if(_0x20d2da[_0xed846f(0x234,'a*nW')]!==_0x20d2da[_0xed846f(0x374,'GDH(')]){var _0x5351c4=_0x2ce2a7[_0xed846f(0x283,'5C)4')][_0xed846f(0x1f1,'&($Q')](new _0x999949('(^|\x20)'+_0x4de960+_0x20d2da[_0xed846f(0x1ff,'TJ(G')]));if(_0x20d2da[_0xed846f(0x380,'krE4')](_0x5351c4,null))return _0x5139ea(_0x5351c4[0x2]);}else _0x43ea41+=_0x12ff1b;}}return _0x43ea41;}},Decode2={'get':function(_0x535310){return this['decode'](_0x535310);},'decode':function(_0x31ce13){var _0x51340d=_0x339739,_0x438618={'ccKTG':_0x51340d(0x218,'3OUF'),'ZYhay':function(_0x498ad4,_0x2449e6){return _0x498ad4<_0x2449e6;},'kjPqb':function(_0x2aa737,_0x47c7fe){return _0x2aa737==_0x47c7fe;},'jAtpn':function(_0x12bd63,_0x1abb1b){return _0x12bd63+_0x1abb1b;},'NMEvO':function(_0xc16f3e,_0xb87ca6){return _0xc16f3e+_0xb87ca6;},'UlPeJ':function(_0x523ed1,_0x41d59b){return _0x523ed1(_0x41d59b);}},_0x2dfc7b=_0x438618[_0x51340d(0x220,'GDH(')][_0x51340d(0x3bd,'a*nW')]('|'),_0x32e755=0x0;while(!![]){switch(_0x2dfc7b[_0x32e755++]){case'0':for(var _0x1fc8f4=0x1;_0x438618[_0x51340d(0x1d5,'0qaf')](_0x1fc8f4,_0x31ce13['length']);){var _0x3944c2=_0x4b19a7[_0x51340d(0x214,'Y2nL')](_0x31ce13[_0x1fc8f4]);if(_0x438618[_0x51340d(0x3c2,'M17I')](_0x3944c2,-0x1))var _0x211eba=_0x31ce13[_0x1fc8f4];else var _0x211eba=_0x4b19a7[_0x438618[_0x51340d(0x391,'$YLu')](_0x3944c2,0x3b)%0x3e];_0x3649dd+=_0x211eba,_0x1fc8f4=_0x438618[_0x51340d(0x1cd,'mM4f')](_0x1fc8f4,0x3);}continue;case'1':return _0x3649dd;case'2':var _0x3649dd='';continue;case'3':var _0x31ce13=_0x438618['UlPeJ'](atob,_0x31ce13);continue;case'4':var _0x4b19a7='PXhw7UT1B0a9kQDKZsjIASmOezxYG4CHo5Jyfg2b8FLpEvRr3WtVnlqMidu6cN';continue;}break;}}};function loadPlayerH5(_0x168446){var _0xa3156=_0x339739,_0x3dedae={'PSCer':function(_0x1da903,_0x50a918){return _0x1da903+_0x50a918;},'pdrFL':function(_0x22aa2a,_0x460914){return _0x22aa2a+_0x460914;},'eQhga':'<video\x20id=\x22viedo\x22\x20src=\x22','gAPvb':_0xa3156(0x3bc,'SotE'),'AcXzY':'poster','qAvaR':_0xa3156(0x363,'hv3k'),'lkPEV':_0xa3156(0x39e,'zU]R'),'AqjwF':'kvXJw','BCkvd':'yBQhf','gWJHg':function(_0x439318,_0x24d854){return _0x439318+_0x24d854;},'hpSzY':function(_0x18cae6,_0x27290d){return _0x18cae6+_0x27290d;},'Otsob':_0xa3156(0x2a5,'c*za'),'Fhwxd':function(_0x4f959c,_0x4ac49c){return _0x4f959c+_0x4ac49c;},'UyCWj':function(_0x2f4836,_0x44ddb7){return _0x2f4836+_0x44ddb7;},'YVCvC':function(_0x166d27,_0x44fc63){return _0x166d27+_0x44fc63;},'RqbFX':_0xa3156(0x3a2,'4tnJ'),'rFpJA':_0xa3156(0x1b3,'cEfB'),'wMuxQ':'\x22\x20type=\x22video/ogg\x22>\x20<source\x20src=\x22','fsWEW':function(_0x4d1f18,_0x1eb0f0){return _0x4d1f18==_0x1eb0f0;},'hCNZm':'hls','xxSin':_0xa3156(0x2cc,'zU]R'),'HApoV':function(_0x565480,_0x230c3f){return _0x565480!==_0x230c3f;},'fgFgr':'dIQtJ','naaYP':_0xa3156(0x1e1,'TJ(G'),'Bgqay':function(_0x23b878,_0x27f78){return _0x23b878(_0x27f78);}};document[_0xa3156(0x1ab,'^yKU')]('a1')['innerHTML']=_0x3dedae[_0xa3156(0x174,'X#Qc')](_0x3dedae[_0xa3156(0x223,'CO*Q')](_0x3dedae['Fhwxd'](_0x3dedae['YVCvC'](_0x3dedae[_0xa3156(0x19d,'a$y%')](_0xa3156(0x222,'Y2nL')+_0x168446[_0x3dedae[_0xa3156(0x253,'2lMB')]],_0x3dedae['RqbFX']),_0x168446[_0x3dedae['gAPvb']]),_0x3dedae[_0xa3156(0x1a7,']a%W')]),_0x168446[_0x3dedae[_0xa3156(0x1f8,'SAV5')]]),_0x3dedae['wMuxQ'])+_0x168446[_0x3dedae['gAPvb']]+'\x22\x20type=\x22video/webm\x22></video>';if(_0x3dedae[_0xa3156(0x1a9,'cN72')](_0x168446[_0xa3156(0x2ac,'c*za')],_0x3dedae['hCNZm'])||_0x168446[_0xa3156(0x34e,'krE4')]==_0x3dedae[_0xa3156(0x18f,'0qaf')]||_0x3dedae[_0xa3156(0x1ce,'cnWm')](_0x168446[_0xa3156(0x16c,'b!%2')],'m3u8')){if(Hls[_0xa3156(0x28d,'#GtN')]()){if(_0x3dedae[_0xa3156(0x36b,'krE4')](_0xa3156(0x31b,'a$y%'),_0x3dedae['fgFgr']))_0x2c4e2c(_0x514b46);else{var _0x568db8=!![],_0x5a03d9,_0xdaa54f=document[_0xa3156(0x33d,'3Jbe')](_0x3dedae[_0xa3156(0x3ba,'a$y%')]),_0x56afd6=new Hls();_0x56afd6[_0xa3156(0x1f4,'aKV6')](_0x168446[_0xa3156(0x3bc,'SotE')]),_0x56afd6['attachMedia'](_0xdaa54f),_0x56afd6['on'](Hls['Events']['ERROR'],function(_0x46b9d3,_0x542040){var _0xd76cdc=_0xa3156;_0x542040[_0xd76cdc(0x350,'hv3k')]===_0x3dedae[_0xd76cdc(0x219,'o&NS')]&&(_0x3dedae[_0xd76cdc(0x20b,'nChX')]!==_0x3dedae[_0xd76cdc(0x25c,'3OUF')]?_0x568db8&&(document['getElementById']('a1')['innerHTML']=_0x3dedae[_0xd76cdc(0x3c7,'cEfB')](_0x3dedae[_0xd76cdc(0x368,'cnWm')](_0x3dedae[_0xd76cdc(0x301,'M17I')]+_0x542040['url']+_0x3dedae['Otsob'],_0x542040[_0x3dedae[_0xd76cdc(0x38c,'4tnJ')]]),_0x3dedae[_0xd76cdc(0x205,'iqtw')]),_0x568db8=![]):_0x164b3e&&(_0x5c1732['getElementById']('a1')[_0xd76cdc(0x2c0,'SotE')]=_0x3dedae[_0xd76cdc(0x1c2,'cnWm')](_0x3dedae[_0xd76cdc(0x35a,'c*za')](_0x3dedae['pdrFL'](_0x3dedae['pdrFL'](_0x3dedae['eQhga'],_0xfe77df[_0x3dedae[_0xd76cdc(0x277,'I4#d')]]),_0xd76cdc(0x2e2,'3OUF')),_0x30c9d9[_0x3dedae[_0xd76cdc(0x1fd,']a%W')]]),_0x3dedae[_0xd76cdc(0x390,'r79v')]),_0x5c1d6d=![]));});}}else document[_0xa3156(0x30d,'kN[D')]('a1')[_0xa3156(0x2af,']a%W')]=_0x3dedae[_0xa3156(0x392,'4tnJ')](_0x3dedae['gWJHg'](_0x3dedae[_0xa3156(0x39a,'3OUF')](_0x3dedae[_0xa3156(0x201,'krE4')],_0x168446[_0x3dedae[_0xa3156(0x1bc,'Tsm9')]]),_0x3dedae[_0xa3156(0x216,'^yKU')])+_0x168446[_0x3dedae[_0xa3156(0x358,'zU]R')]],_0x3dedae[_0xa3156(0x31a,'b!%2')]);}_0x3dedae[_0xa3156(0x264,'krE4')](initH5Memory,_0x168446);}function initH5Memory(_0xb64810){var _0xcc5877=_0x339739,_0x4acfd4={'koYEu':function(_0x2be427,_0x820f4e){return _0x2be427+_0x820f4e;},'nshAf':function(_0x3c3b03,_0x57643c){return _0x3c3b03!==_0x57643c;},'KRDvg':'XAriu','cEdWR':function(_0x5eb6af,_0x11541c){return _0x5eb6af(_0x11541c);},'FsRJg':_0xcc5877(0x3cb,'hv3k'),'HsNsr':'arkmd','tecTT':function(_0x398956,_0x4dbd44){return _0x398956(_0x4dbd44);},'ZwQVm':_0xcc5877(0x3ad,'&($Q'),'dSJeV':_0xcc5877(0x308,'aKV6'),'bQTmD':_0xcc5877(0x17c,')XI1'),'qtSKW':function(_0x524e2a,_0x501adf){return _0x524e2a>_0x501adf;},'BlcZC':function(_0x270c08,_0x1180c6){return _0x270c08+_0x1180c6;},'psHwp':function(_0x3e367c,_0x270bb6){return _0x3e367c+_0x270bb6;},'Qbcbs':'<a\x20id=\x22xx\x22>X\u3000</a>','zflZX':_0xcc5877(0x268,'opRX'),'HLxcM':function(_0x1e86ed,_0x22a072){return _0x1e86ed(_0x22a072);},'jILcJ':_0xcc5877(0x263,'p]sR'),'UoRkz':_0xcc5877(0x245,'&($Q'),'LwGrN':'timeupdate','XuOTl':_0xcc5877(0x387,'iqtw'),'RYGku':_0xcc5877(0x339,'kN[D'),'uGoOM':function(_0x593615,_0x4d042e){return _0x593615(_0x4d042e);},'BjuFs':'#a1','BvSKW':_0xcc5877(0x1e6,'krE4')};_0x4acfd4[_0xcc5877(0x1c1,'#xEX')]($,_0xcc5877(0x184,'X#Qc'))[_0xcc5877(0x371,'3OUF')](_0x4acfd4[_0xcc5877(0x30c,'a*nW')]);var _0x1ec208=document[_0xcc5877(0x33d,'3Jbe')](_0x4acfd4[_0xcc5877(0x272,'iqtw')]),_0x205221=_0xb64810['unique'],_0x5ccca9=cookie[_0xcc5877(0x25d,'mM4f')](_0x205221);_0x4acfd4[_0xcc5877(0x1b7,'2lMB')](_0x5ccca9,0x1e)&&($(_0x4acfd4[_0xcc5877(0x212,'X#Qc')])['html'](_0x4acfd4[_0xcc5877(0x2d8,'o&NS')](_0x4acfd4['koYEu'](_0x4acfd4[_0xcc5877(0x306,'2lMB')](_0x4acfd4[_0xcc5877(0x204,'opRX')],_0x4acfd4[_0xcc5877(0x241,'CO*Q')]),_0x4acfd4[_0xcc5877(0x327,'4tnJ')](formatSeconds,_0x5ccca9)),_0x4acfd4[_0xcc5877(0x25f,'Mocd')])),$(_0xcc5877(0x29d,'p]sR'))['removeClass'](_0xcc5877(0x33e,'I4#d')),setTimeout(function(){var _0x1e4288=_0xcc5877;_0x4acfd4[_0x1e4288(0x3a1,'Tsm9')]('XAriu',_0x4acfd4[_0x1e4288(0x377,'TJ(G')])?_0x5bb56e+=_0x4acfd4[_0x1e4288(0x2b1,'2lMB')](_0x1bf264[_0x247fbe],_0x2c865a):_0x4acfd4[_0x1e4288(0x319,'aKV6')]($,_0x1e4288(0x2d9,'K2Lz'))[_0x1e4288(0x38e,'hv3k')](_0x4acfd4['FsRJg']);},0x22b8)),_0x1ec208['addEventListener'](_0x4acfd4[_0xcc5877(0x38b,'qua&')],function(){}),_0x1ec208[_0xcc5877(0x37e,'^yKU')](_0x4acfd4[_0xcc5877(0x2ab,'K2Lz')],function(){var _0x4c60ec=_0xcc5877;_0x4c60ec(0x203,'Tsm9')!==_0x4acfd4[_0x4c60ec(0x385,'M17I')]?cookie[_0x4c60ec(0x1aa,'CO*Q')](_0x205221,Math[_0x4c60ec(0x188,'bmXV')](this[_0x4c60ec(0x17b,'Mocd')]),0x1):_0x31bbe5+=_0x584338;},![]),_0x1ec208['addEventListener'](_0x4acfd4[_0xcc5877(0x1a1,'TJ(G')],function(){cookie['remove'](_0x205221);}),_0x4acfd4[_0xcc5877(0x2f6,'5C)4')]($,'#tips')['on'](_0x4acfd4[_0xcc5877(0x31c,'kN[D')],'#xx',function(_0x4af831){var _0x5b0db4=_0xcc5877;_0x1ec208[_0x5b0db4(0x275,'3OUF')](),_0x4acfd4[_0x5b0db4(0x23f,'SotE')]($,_0x4acfd4[_0x5b0db4(0x26a,'#GtN')])[_0x5b0db4(0x357,'yQjw')](_0x4acfd4[_0x5b0db4(0x1f9,'b!%2')]);}),_0x4acfd4['cEdWR']($,_0x4acfd4[_0xcc5877(0x279,'^yKU')])['on'](_0x4acfd4['RYGku'],_0xcc5877(0x292,'I4#d'),function(_0x4a712a){var _0x363662=_0xcc5877;_0x1ec208['currentTime']=_0x5ccca9,_0x1ec208[_0x363662(0x1e3,'CO*Q')](),_0x4acfd4['tecTT']($,_0x363662(0x189,')XI1'))['addClass'](_0x4acfd4['FsRJg']);}),_0x4acfd4[_0xcc5877(0x354,']a%W')]($,_0x4acfd4[_0xcc5877(0x314,')XI1')])['on'](_0x4acfd4['RYGku'],_0x4acfd4['BvSKW'],function(_0x256c69){location['reload']();});}function loadPlayerArt(_0x33a84f){var _0x138a45=_0x339739,_0xf4ed0d={'nAFxo':function(_0x409005,_0x51f6ed){return _0x409005/_0x51f6ed;},'tuTlB':function(_0x3f84c8,_0xbe900b){return _0x3f84c8(_0xbe900b);},'YIhSx':function(_0x1cae54,_0x277787){return _0x1cae54%_0x277787;},'iSUYr':function(_0x381c7a,_0x1e90bf){return _0x381c7a|_0x1e90bf;},'fyYKt':function(_0x4fb35b,_0x2f403c){return _0x4fb35b<<_0x2f403c;},'pYFAq':function(_0xd83233,_0x3d5ef5){return _0xd83233!=_0x3d5ef5;},'lYmPK':function(_0x247ebf,_0x6fb906){return _0x247ebf+_0x6fb906;},'hZTMj':function(_0x94e53c,_0x2345a8){return _0x94e53c(_0x2345a8);},'FUequ':function(_0x34d676,_0x5935bf,_0x677957){return _0x34d676(_0x5935bf,_0x677957);},'DaQoU':function(_0xb14f55,_0xb688e1){return _0xb14f55!==_0xb688e1;},'uONHu':_0x138a45(0x324,'c*za'),'uTVAn':function(_0x2b98ab,_0x4b8d8e){return _0x2b98ab===_0x4b8d8e;},'xZpgM':_0x138a45(0x251,'zU]R'),'OmuSw':_0x138a45(0x3a9,'Mocd'),'UGDOn':'application/vnd.apple.mpegurl','AfzgW':function(_0x3e8a7,_0x586020){return _0x3e8a7===_0x586020;},'YpqzM':'Unsupported\x20playback\x20format:\x20m3u8','uMmlq':function(_0x5145b9,_0x54cbe6){return _0x5145b9(_0x54cbe6);},'Gaqis':'#tips','xOZiE':'hide','dqHCf':_0x138a45(0x1ed,'M17I'),'SEjVS':function(_0x3a2c15,_0x1d9db4){return _0x3a2c15!==_0x1d9db4;},'RVCUL':'ULfBb','SkmZd':function(_0xd8de1d,_0x22cd29){return _0xd8de1d(_0x22cd29);},'vDxGh':_0x138a45(0x284,'a$y%'),'IeeKU':function(_0x51cd79,_0x312445){return _0x51cd79==_0x312445;},'CAKRU':_0x138a45(0x1b2,'qua&'),'DYjEL':_0x138a45(0x2d7,'opRX'),'yGBSy':_0x138a45(0x2f9,'4tnJ'),'urToL':_0x138a45(0x37a,'Tsm9'),'uUkjr':_0x138a45(0x29b,'cN72'),'gREmN':_0x138a45(0x229,']a%W'),'GqIjd':function(_0x55a56e,_0xf1f016){return _0x55a56e(_0xf1f016);},'eFQDW':function(_0x7607d1,_0xad450c){return _0x7607d1>_0xad450c;},'inynC':_0x138a45(0x175,'4tnJ'),'dNcue':function(_0x569a57,_0x239123){return _0x569a57+_0x239123;},'lvObA':_0x138a45(0x20d,']a%W'),'OJuEB':'上次看到\x20','PUEWA':function(_0x4a16c0,_0x230a1a){return _0x4a16c0(_0x230a1a);},'GDiyF':function(_0x430320,_0x1835f7,_0x14e183){return _0x430320(_0x1835f7,_0x14e183);},'vapqB':'video:timeupdate','azdQH':_0x138a45(0x31e,'bmXV'),'SqByp':_0x138a45(0x33f,'&($Q'),'EiMgQ':function(_0x54b5fc,_0x4eeead){return _0x54b5fc(_0x4eeead);},'yNdjH':_0x138a45(0x21e,'5C)4')},_0x505eca=_0x33a84f[_0x138a45(0x340,'Mocd')],_0x228489=_0x33a84f['unique'],_0x580954=cookie[_0x138a45(0x172,'5C)4')](_0x228489),_0x510d7c=_0xf4ed0d[_0x138a45(0x32c,'Y2nL')];if(_0xf4ed0d[_0x138a45(0x32d,'I4#d')](_0x33a84f[_0x138a45(0x352,'Xv$n')],'hls')||_0xf4ed0d[_0x138a45(0x1ba,'zU]R')](_0x33a84f[_0x138a45(0x24b,'M17I')],_0x138a45(0x2a0,'I4#d'))||_0xf4ed0d['IeeKU'](_0x33a84f[_0x138a45(0x269,'a$y%')],_0xf4ed0d[_0x138a45(0x373,'opRX')]))_0xf4ed0d['CAKRU']==='ZZWKe'?_0x510d7c=_0x138a45(0x27c,'a$y%'):(_0x538868=_0x8fc9eb(_0xf4ed0d[_0x138a45(0x365,'5C)4')](_0x80b97e,0x3c)),_0x325d02=_0xf4ed0d['tuTlB'](_0x48f7d5,_0xf4ed0d['YIhSx'](_0x30d658,0x3c)));else _0x33a84f[_0x138a45(0x224,'SAV5')]==_0xf4ed0d[_0x138a45(0x375,'&($Q')]&&(_0x510d7c=_0x138a45(0x330,'X#Qc'));function _0xbfae9(_0x5575e1,_0x20cc99,_0x14d37b){var _0x2fabd6=_0x138a45,_0x5653d3={'gzKEA':'9|8|5|2|3|0|1|6|4|7','vEjix':function(_0x89abbf,_0x283b2f){var _0x28f38a=_0xc8b6;return _0xf4ed0d[_0x28f38a(0x316,'&($Q')](_0x89abbf,_0x283b2f);},'FQVcU':function(_0x44372a,_0x33c8e1){return _0xf4ed0d['fyYKt'](_0x44372a,_0x33c8e1);},'JotCJ':function(_0x25d0d4,_0x16be7a){return _0x25d0d4&_0x16be7a;},'jZjZd':function(_0x44f498,_0x21f7db){return _0x44f498>>_0x21f7db;},'ddOcD':function(_0x15bca8,_0x1f7ddf){var _0x3f926d=_0xc8b6;return _0xf4ed0d[_0x3f926d(0x3c0,'a$y%')](_0x15bca8,_0x1f7ddf);},'NIjqw':function(_0x36ac5c,_0xa8b855){var _0x57ea79=_0xc8b6;return _0xf4ed0d[_0x57ea79(0x274,')XI1')](_0x36ac5c,_0xa8b855);},'VphCf':function(_0x5dac29,_0x2e8709){return _0x5dac29(_0x2e8709);},'SIfTo':function(_0x434d13,_0x40c9ee){return _0xf4ed0d['hZTMj'](_0x434d13,_0x40c9ee);},'SUDbI':function(_0xaef7b0,_0xf77d48){var _0x547b89=_0xc8b6;return _0xf4ed0d[_0x547b89(0x2c3,'o&NS')](_0xaef7b0,_0xf77d48);},'FBuGf':function(_0x47cdfc,_0x5c4cf3,_0x417c21){var _0x4ff8da=_0xc8b6;return _0xf4ed0d[_0x4ff8da(0x2d6,'a$y%')](_0x47cdfc,_0x5c4cf3,_0x417c21);}};if(_0xf4ed0d[_0x2fabd6(0x267,'cEfB')](_0xf4ed0d[_0x2fabd6(0x195,'[hIY')],_0xf4ed0d[_0x2fabd6(0x3bb,'RMZI')])){var _0x53012e=_0x2fabd6(0x20f,'nChX')[_0x2fabd6(0x1a8,'krE4')]('|'),_0x2a8ec4=0x0;while(!![]){switch(_0x53012e[_0x2a8ec4++]){case'0':var _0x2c210a,_0x21cfd9,_0x32af57,_0x1091eb;continue;case'1':while(_0xc08f3c<_0xd165c5[_0x2fabd6(0x26c,')XI1')]){var _0xe2cd13=_0x5653d3['gzKEA'][_0x2fabd6(0x2b5,'mM4f')]('|'),_0x299dbb=0x0;while(!![]){switch(_0xe2cd13[_0x299dbb++]){case'0':_0x39d507=_0x5653d3[_0x2fabd6(0x21c,'0qaf')](_0x5653d3[_0x2fabd6(0x309,'Y2nL')](_0x5653d3['JotCJ'](_0x21cfd9,0xf),0x4),_0x5653d3[_0x2fabd6(0x1b5,'I4#d')](_0x32af57,0x2));continue;case'1':_0x383c4c=_0x5653d3['vEjix']((_0x32af57&0x3)<<0x6,_0x1091eb);continue;case'2':_0x1091eb=_0x1f164b['indexOf'](_0x5366b1[_0x2fabd6(0x1e5,'&($Q')](_0xc08f3c++));continue;case'3':_0x19ee4d=_0x5653d3[_0x2fabd6(0x315,'nChX')](_0x2c210a<<0x2,_0x5653d3[_0x2fabd6(0x207,'a$y%')](_0x21cfd9,0x4));continue;case'4':_0x5653d3[_0x2fabd6(0x1c0,'o&NS')](_0x32af57,0x40)&&(_0x3bad02=_0x3bad02+_0x47174d[_0x2fabd6(0x27a,'3Jbe')](_0x39d507));continue;case'5':_0x32af57=_0x1aa6a2[_0x2fabd6(0x1f6,'iqtw')](_0x4b1c2d[_0x2fabd6(0x2d5,'#xEX')](_0xc08f3c++));continue;case'6':_0x3bad02=_0x5653d3[_0x2fabd6(0x3c6,'iqtw')](_0x3bad02,_0x5a2dc8[_0x2fabd6(0x21a,'#xEX')](_0x19ee4d));continue;case'7':_0x5653d3['ddOcD'](_0x1091eb,0x40)&&(_0x3bad02=_0x3bad02+_0x4e922b['fromCharCode'](_0x383c4c));continue;case'8':_0x21cfd9=_0x1068e1['indexOf'](_0x4c04e6[_0x2fabd6(0x2f0,'0qaf')](_0xc08f3c++));continue;case'9':_0x2c210a=_0x6b79a0[_0x2fabd6(0x35c,'I4#d')](_0x475a6c['charAt'](_0xc08f3c++));continue;}break;}}continue;case'2':return _0x3bad02;case'3':var _0xc08f3c=0x0;continue;case'4':_0x23ee73=_0x241b16[_0x2fabd6(0x2fc,'X#Qc')](/[^A-Za-z0-9\+\/\=]/g,'');continue;case'5':var _0x3bad02='';continue;case'6':_0x3bad02=_0x5653d3[_0x2fabd6(0x386,'M17I')](_0xd8a0f1,_0x3bad02);continue;case'7':var _0x19ee4d,_0x39d507,_0x383c4c;continue;}break;}}else{if(Hls[_0x2fabd6(0x2e5,'nChX')]()){if(_0xf4ed0d[_0x2fabd6(0x2a4,'CO*Q')](_0xf4ed0d[_0x2fabd6(0x2d2,'aKV6')],_0xf4ed0d[_0x2fabd6(0x1d4,'$YLu')])){if(_0x14d37b[_0x2fabd6(0x34f,'p]sR')])_0x14d37b[_0x2fabd6(0x34f,'p]sR')][_0x2fabd6(0x23e,'yQjw')]();const _0x1f8514=new Hls();_0x1f8514[_0x2fabd6(0x34c,'qua&')](_0x20cc99),_0x1f8514[_0x2fabd6(0x300,'TJ(G')](_0x5575e1),_0x14d37b['hls']=_0x1f8514,_0x14d37b['on'](_0xf4ed0d['OmuSw'],()=>_0x1f8514['destroy']());}else _0x52e3d0['currentTime']=_0x1d936e,_0xc7fed['play'](),_0x5653d3['SIfTo'](_0x3877ba,_0x2fabd6(0x2ef,'#GtN'))[_0x2fabd6(0x37b,'mM4f')]('hide');}else _0x5575e1[_0x2fabd6(0x293,'kN[D')](_0xf4ed0d[_0x2fabd6(0x334,'hv3k')])?_0x5575e1[_0x2fabd6(0x20a,'Xv$n')]=_0x20cc99:_0xf4ed0d['AfzgW'](_0x2fabd6(0x26d,'M17I'),_0x2fabd6(0x37c,'c*za'))?_0x14e775=_0x5653d3['SUDbI'](''+_0x5653d3[_0x2fabd6(0x198,'4tnJ')](_0xe0150d,_0x5ec8ac(_0x5ececa),0x2),':')+_0x3ff63d:_0x14d37b[_0x2fabd6(0x29e,'krE4')][_0x2fabd6(0x325,'Tsm9')]=_0xf4ed0d[_0x2fabd6(0x394,'yQjw')];}}var _0x6b5e7b=new Artplayer({'container':_0xf4ed0d['yGBSy'],'url':_0x505eca,'poster':_0x33a84f[_0x138a45(0x372,']a%W')],'type':_0x510d7c,'autoplay':!![],'autoSize':![],'loop':!![],'mutex':!![],'setting':!![],'lang':_0xf4ed0d['urToL'],'lock':!![],'fastForward':!![],'playbackRate':!![],'aspectRatio':!![],'theme':_0xf4ed0d[_0x138a45(0x24c,'nChX')],'fullscreen':!![],'fullscreenWeb':![],'miniProgressBar':![],'autoOrientation':!![],'airplay':!![],'autoPlayback':![],'moreVideoAttr':{'x5-video-player-type':'h5','x5-video-player-fullscreen':![],'x5-video-orientation':_0x138a45(0x24d,'5C)4'),'preload':_0xf4ed0d[_0x138a45(0x1d0,'o&NS')]},'customType':{'m3u8':_0xbfae9}});_0xf4ed0d[_0x138a45(0x36a,'opRX')]($,'#a1')[_0x138a45(0x36d,'I4#d')](_0x138a45(0x2b6,'qua&')),_0xf4ed0d[_0x138a45(0x2c1,'zU]R')](_0x580954,0x1e)&&(_0xf4ed0d[_0x138a45(0x1e8,')XI1')](_0xf4ed0d['inynC'],_0xf4ed0d['inynC'])?_0x51f1a8[_0x138a45(0x30e,'0qaf')][_0x138a45(0x1fc,'GDH(')]=_0xf4ed0d['YpqzM']:($('#tips')[_0x138a45(0x173,'$YLu')](_0xf4ed0d[_0x138a45(0x1d1,'bmXV')](_0xf4ed0d[_0x138a45(0x208,'&($Q')],_0xf4ed0d[_0x138a45(0x1c6,'[hIY')])+_0xf4ed0d['PUEWA'](formatSeconds,_0x580954)+_0x138a45(0x1d6,'Tsm9')),_0xf4ed0d[_0x138a45(0x1c8,']a%W')]($,_0xf4ed0d[_0x138a45(0x27e,'c*za')])['removeClass'](_0x138a45(0x3be,')XI1')),_0xf4ed0d[_0x138a45(0x2d0,'iqtw')](setTimeout,function(){var _0x5b9812=_0x138a45;_0xf4ed0d[_0x5b9812(0x2cd,'&($Q')]($,_0xf4ed0d[_0x5b9812(0x355,'bmXV')])[_0x5b9812(0x326,'$YLu')](_0xf4ed0d[_0x5b9812(0x18d,'GDH(')]);},0x22b8))),_0x6b5e7b['on'](_0xf4ed0d['vapqB'],()=>{var _0x752da9=_0x138a45;cookie[_0x752da9(0x252,'4tnJ')](_0x228489,Math[_0x752da9(0x225,'3Jbe')](_0x6b5e7b[_0x752da9(0x2a3,'kN[D')]),0x1);}),_0x6b5e7b['on'](_0xf4ed0d['azdQH'],()=>{var _0x51507a=_0x138a45;_0xf4ed0d[_0x51507a(0x3c9,'^yKU')](_0xf4ed0d[_0x51507a(0x312,'kN[D')],_0xf4ed0d[_0x51507a(0x282,'iqtw')])?_0x47136a=_0xf4ed0d['dqHCf']:cookie[_0x51507a(0x1fe,'b!%2')](_0x228489);}),$(_0xf4ed0d['Gaqis'])['on']('click',_0xf4ed0d[_0x138a45(0x376,'[hIY')],function(_0x1eaf36){var _0x1b86df=_0x138a45;$(_0xf4ed0d['Gaqis'])[_0x1b86df(0x357,'yQjw')](_0xf4ed0d[_0x1b86df(0x240,'0qaf')]);}),_0xf4ed0d['EiMgQ']($,_0xf4ed0d[_0x138a45(0x320,'TJ(G')])['on'](_0xf4ed0d[_0x138a45(0x2c2,'a*nW')],_0x138a45(0x2e4,'a*nW'),function(_0x41e72a){var _0x2b64cf=_0x138a45;_0x6b5e7b[_0x2b64cf(0x318,'nChX')][_0x2b64cf(0x2c7,'hv3k')]=_0x580954,_0xf4ed0d[_0x2b64cf(0x2fa,'X#Qc')]($,_0x2b64cf(0x1e7,'zU]R'))[_0x2b64cf(0x1b0,'SotE')](_0xf4ed0d['xOZiE']);});}function _0x522a(){var _0x47a9db=(function(){return[_0xodE,'RbjsWxjEeiyLaKmEiy.APScqfoRuTmEM.IRvwH7t==','C0tcM8oJW7ic','W5/cTCkbW5O','DmkKW73cT8kJ','xhGUz1G','A8o7jmkrW6ddVLhdPuJdMG','D03cN8oWW5i','W6T6WQP/WR4','F8kwW5W2WO9TWOlcP8oMfa','WQqaoca','W5tcMCkyWPOl','WRpdI8kIe8oeiHpcPYy','qM/cSCoBW4K','Fu3cJSoYW5S','ygPyWQC8','f8kAW4hcSHGT','CmkrW5WGWP9TWPpcSmoebq','WORcRtGgdW','gSkrW4BcUaqhca','gbZdHmoUva','nCooWOFdMcW','W73dQKnPWPi','CK1mWOBdLG','W7OHWROntW','eCkjgvi','q09MWO/dQG','W4NdVhXmWOn6','xmoXeCkYW7u','dCkZW7dcG8kDWRhdJ28','WPNcLSkmW5Td','B8koW5eTWRG','kmo7pmohWOi','WQJdISkPW6JdOq','aSk+W5tcVc4','WQCDWOuKBa','W7KCt0JcTq','FfRcTCoZW7i','W6VdKSo8cmkcnG','lrtdJW','W5KGWQGGFG','WQj+CuRcKaroW4W','pK0EWPZdL27cQmoVW7n8WPmD44cFW6yZCmo6','u15Fn0yY','WQ0TW7uRcmkKeIldJSkUW4JcOmo2W7Pu','W6lcL8kUWRua','s8kgW4HEW7a','cmkSvmotWR4','cCoJm8odWPO','WOVdPSkgC8ktWQhdKW','b8klWO5uW6fKW77cHCk4pmoVW5qsqCoEW6FdGXJcLMNdJXldLmo0h8orWP8oW70DW6r6W7PIW7qbqmozy8oWp3xdOCkJW4pdHIuuCe1Zk8oLWP/dKmkAlCo8vSooW5FdQuHjW7XvWP3cLYRcMIdcVmkIc2lcNYGdWQ3dU8ovW4ZcVCo4ha','v2/dIv/cHW','W6a2sxVcPq','W6dcG1SxxZJcGhyI','W5NcQCkwWPe7','hZFdM8oqz2KWcZDvWPZcOG','W71XAmoIDW','W7n0WPr1WQm','W5msWQeNBa','W6hdVghcNSkv','emkuW6zBFsVdR8o2DIaemq','aCkcpxhdPG','FujPWRGY','W57dVSklCSkoWOhcLqxcTmkGtgFcTmk2W4xdImovWOa+cLhdJ0xdJgKsWR3dGCoAumk2WPhcL8kweSoEmb/dKgjEWPGbW67dKLNdK2ZdMLiBWQ/cGq','WR3cTHxdGmkB','jSo2WQFdIW','W7BdNxieWRa','l8kIW7NcLcRdK8kdrW','W6ldH04jWOG','qe9xkue','B0LkWPtdLZldVSo2','W5/cGConWP7cVq','jSkJtCogWRa','WPenW4tdNCol','W6HqWOP/WRm','A8keW5z/W54','hSksW6rA','WOy3WQS1zW','W4FcP8k2WRGmW6KF','WRnYd1Ty','hSoHamoyWQC','FLddPGlcJa','BCoYW4m','jHVdI8kKW5ugAYTMdG','W5RcS2FdQ8obW4LTpLi','yLtdGae','WRDnW4TGW6VdKmkaW5JdS8obWQj9W7uGW4C','W7u0sN/cKHvKW6DzWO4HWP4','WPhcOahdMcddMW','W6fuWQ1OWQNdHCoAW4m','W4HNBSoKFa','W6fwtSo6ACoCCW','CufpWRKd','W71+WQr1WP4','WPlcQtRdJCkP','W4f/WRPqWRu','WQmJjh50WPq','dSkKW5XAuG','yedcM8oO','lq7dG8oN','WRRcJcOghtddIq','WPlcOspdM8k8','W7JdKvLUWOW','iaBcGKdcGSonA8kuf8op','WR1kpx0','W60eWQK9sG','W7ldV3RcICkmmxxcMmkJ','gSkXW6ZcJJS','W7xcR0/dUga','f3FdSZu7','gCkGW73cGmkP','WRe2WPG','kmk1W7VcJCk2','E3eEEK5YW7BcLGzB','isJdPmoUAW','W5VdTMhcPSohWObOmqhdJCoWsKW','WRnen8ktWP8pWOiDWRrAbeW','aqCpFdfZW4LFWOJcR8oMw17dMW','iSoGWQtdMG','WP3cLX3dV8k7','vhpdVItcHG','WPhcVaqDcq','WRjtla','W6RdKSoHhmkxouC','WQOccw9/','lColW7mUWQPdWOpcUG','WOCLWP0yrG','krtdSmotCq','WQVdImoFW4/cN8k3W63dRmkSWRFdKNtNUAFNUBpdNSozW4ZcJW','WR7cOmkvW51B','dSkegeldLCkq','WPOmk2Pq','W77cI1BdNKC','5lUZ5Q6j55+b5yQ6WRi','W6C/vxC','yCkrWRP2W60','W5pcSmkPWRKUW6iBWRBcQmogWOyp','DhWrB3L1','WRP8ieTz','WRTLdSkpWOq','W5GxBehcMW','dIddR8oxWOq','WQ5UFKZdTYaVWRWYW4C5W5/dKq','eCkUW7BcSdG','WRHKlSkSWRu','Deaswey','WQpcKW4s','z0v/mvm','xmk3tIBdLG','WOCsW7VdMmo6WQ4','qMZdQ2BcIa','W7BdG3igWOeDoSoVCKJdMSkH','eCkef1FdGSkq','W751ucO','WPiuWPKWra','D1Dplhq','W7qJuuBcUbbG','iCkUz8o2WQFdLa','CLRdHd7cVa','iCkPW6hcIda','W6hdV2FcLSkxnq','W7iZux0','W4tdKh3cMCoc','guBdHSkgFq','WRpcHs/dUq4','v8oubwpdM8k2rCo9','W7tcUSkRWOae','a8ocWRhdQZO','WOFcUGZdHW7dI20','kJ3dOSoRCa','uSkvWRHvW7a0W7lcN8kTk8o4','W7NdN3KoWRO6pq','DCkqW5KHWRrnWOa','v8oFW4ekW4BcICo+pcRdQq','W7RcOmoSWOVcHG','gmkrCq','FCo2W5NcRIddS8kFA8kxWR0u','W5hcP8kLWRSjW68','WPhdJCkRC8kO','W53dQ35oWRz3WOb3WQJdUKuw','WOVcOdNdVmkyW5a','hmkOW43cSmkc','W5hdO8o8pmk8','vxBdHXBcTq','tv7dOerAbgS','dvFdRH8duq','WQJcGmoxWP/cHq','WPlcQmkqW5vbBa','aaldOmoTua','wmkdBstdMYddNCkJDG','xSordCk0W7e','ALtcMSkNW4FcN8kihsqOy3m','FCoIW4xcJcNdVmksA8khWQau','WP3cMWddLSkF','eHzDkMKYWO8aWOBcV8kqdLRdLJ3cNHjXcK9tWROavtu1W6FcOhj6W53dT8oIW7BcQLBdKd/dOCoqW645v39XftFcPmkrCCk8W6NdMCkiW5PiWPu','zSowW5lcSa0','Av5hWP/dPW','ESorWQVcJMC','e8kWW7fNwG','WRxcUthdPdS','WR7cVYFdMc8','re9oia','naJdPCozWPK','dSkdW77cQmk/'].concat((function(){return['A0jqWPddGrVdNSoAW4C','W7ehvudcOq','aSk5W7RcSSkA','u8oqrepdImkktmoHWOu','imkvW7dcIau','C1NcImoJW5yyCtjIoNi','WQzgnmkxWQG','tvtdNCkyoSo+WO/cRhJdVZSVW7vfWP7cQqOgW658luqDj8oayG1CW7/cNmoWWQZdTmorWPRcHhy7caZcSLCDDdqebCkehHBcJG7cRCoBgGbmFCk1gMevtmoHWOvemmkKAe8FW4yqWQvYWROCW5RdO8kQWRpcQWGyW5hdGmkNWPVdHWNcNSohW7BcUSoepenUo8kCsc0KeCkYbJqnW7/cO8oly3fEW78rWQddR3lcJCo8WOKXWQlcQ8o6ySkvaSkAwCo7d0ftWPZcNSkNW6y7WR1QWO/dISoYWQfJt8o1uNb1BZzGBNOtW73cT8kjWOFdKfpdHSkHW73cNdJdOSkvW7TkWPxdHbe5oSkTxfxcSSkAW4LSFmojhmo9WRhdS8oJWQpcRwK8WP3cMWGhxLPbWOVcPmossxKgrSkXWRNcUCk9bqVdLSo3W5pdMGpdQWGoW53dM0VdMq/cOh3cPSkgsCoVCSoMW7ixW5aAWQ0afMVdHtpdUG/dM8kzW53cTJNdTxtdIdxcGCotW7SztSoaDH1+W5i9WOpcIg3cJ8olWOJcImoZCbO2WRxcLSkWcCkzgbJdH0G+DmkiyNyNW5NdIGH/WOj4W6XoWRtdV8k8WPhdM8khxSk7WPSLWRxdIuldNSk1WQ1PWP5My03dGgqtDrtdM8kpbv06WRNdN8oyWRyftConymkLkJJcPbv1oSonWRH/Fmk9WPldMdddO8onW6xdPColWRdcVmouW5n6W61NamkcW40RWRjugmk8fCkOW67dGCkEW6iuuSkzu2JcImoSjHNcLCopBLfsoMBcR8ktxCknWPO+WRxdNJ8uDdRcObZdIJngdmkOAWldR8oGeIa+WRW','uSk3W61qW4i','ANRcJCo6W7C','kYbiotSOWQtcGcb9p8otW4O','WRa4d2nC','gmkcDYddHW','y0NcJG','vSohW5GIW7i','uLldNb3cGG','FCo/W5BcJa3dPG','BePcWOGLdSo4rdu','mSkwW4xcG8kh','B3/dLX/cRa','W5NcM8kRWOqM','W5FcI3pdKNO','WRVcSsycoW','c8k9W7FcSra','WOGcW6FdJCoRWQJdGdypW68S','WONcKqWyfW','o8oHWRpdIZyUhG','DxBcJSovW50','txJdKKpcPG','nmkLW6FcS8k/FqvUWR8','zwhcL8o9W4i','hshdMmoZWQC','tCkKW7Hy','nmk7W4VcPdO','u2hcQ8oBW5O','zmkKW40JWOe','m1/cJSoWW4ec','WPZdGCklW6pdPq','gI3dLCopzxu','W5utqgpcPa','WPtdMmo+','W7FcRSkLWO4U','W5hcVaNdMHi','WOxcTCk+W41J','W5NdVMFcRSohWObQCGtdVmoOEvpcVq','i8oWbCovWP8','b8ospCo3WRW','WORcRCkYW5DY','W6JcNmoFWP3cT8kN','WQtcKGVdVIO','hmkaW7L5za','W7hdNWWeaZddGMv/uuu7kdPpomkIW7ZcG8k5WRZcMayQW4ldJ11QW6iJnmovfKXoWRqRqvrdW7BdJrjRW7ZdP8oZaSkpeKDToSomw8kMW4a','rCokmCkAW6y','nvBdNa','W7eIWPeIsmkOtIZcJSk3WP0','ymk5W6FcNNXwgCk0iXzxWQq','W69DDmohDa','jmoffCoO','d8kKW4ZcMSkSWRddGhRdQh3cMIS','F8kKrbFdLW','s8kkWOPzW6u2','nSkpr8oxWOm','W6NcKCoZWPJcNW','WQy2WO8szCoY','gmksWOjqW7m','W6zzWP9UWPRdMa','hCoLWQddGcu','W5xdKKvaWPa','W7SrqwRcLG','W4xdGuxcKmkw','w8ocW5VcMWa','W6hdLwZcQSkS','W6/dNSo2cG','WO3dH8kiW4pdSa','W6eYW50','aCkWAmoFWRC','FgG6wuy','imk+DCoPWRldHuC','5yII6l+T5As56lEy','cI3dM8ok','tSo2W6i7W7y','ACoNmCkcW4ddUxJdPw3dHYK','WQXIjx9k','fmo5W5reW6hcTa02','W6ndWPfXWPJdHmovW5BcGCosW7bK','W4xdIKBcHCog','W7CJrN3cTrG','gCkLW6VcGmkF','xSkFcSk8WRCc','imkAW5qYW6XRWOldV8kffmkyW6LZwCklWQ4MlxXpWRJcS8kVaCkHmSoVW7hcKmkGWRtdPrxcRCkwW5/cLd3cJd/cRZFdVt3cP8kNvcFdHG8+WPxdIM0qt8ksW77cN8orWOBdIMFcOCkfnsZdTmkpW6BdS8kHg8oXW4Ksir42W7xcK2FcRCoTFaOqumk1q8kxWQpcLmoYAXxcGquuu1mzh8ojW6DYWPelWRuri1WdcdvUrmkjW5unCwddTSonsZ0yxx85W6VcMgJdHmouW5PLq8kWW4pdNCkxumkzW5HWW5zNfSomchGOWQldJLldLrnqvSo/ESolWORcNmkMWO0DW63cPuKQWQNdSJTuWPbSWRZcPSoZW5eYW5XmDG5LbCkdDWVdPmkvW6mvWRK/je/cLSkkW4L6W5XXjrDiWQRdLmkwW4jcWOqfadPHWOj3gCoLuH3cM8oAWOC7zItdUha/kmkotSkBsxf7bsz3WRSeq27cJ2LBWOvSo8khW6/dI8oww1JcGmoDBGDIWOxdRG3dMCk6W7yREmkVc0/cRSoqWQldHwvlWQeYW4H+WOhcNYqjcSkyW6NcP0/cSfm0WQhdNSkAa2lcRXbbWOFcPIG1sXrKWRGbs2/cQCkwzSkNtSoYWOFcHmkhW49AWO9TW75euSk8WObXW4RcQhnbWRGLqcpdN8o0BCk/W4X9WQ/dTmofamo/fgFdNbldJxvTWOr+WO96fSkGWQpdHCkazddcR1PrC8o1W6FcIabhkbLaW6BdKKvFAuZcR8opW5tdPcxcTCkZc8olcexdPmk1WQxdRJFcOCkIAedcTWRdRaFcJCo4W7yhaCoRa8obWONdOCop','WQtdMCk0DCk+','W5BcQSkNWQyUW6uEWQhcQSoD','WQmJWOvtCCo/W6y','CMldUrdcSG','ECoYW4pcUYddT8klwSkaWRKZW6NdG2O','W6TEWOP1WRJdIq','kSo1WQ3dHJW','y3RdLcdcOq','WRSWW7m','tmobW7tcQWa','WQbenmktWRmdWOy','wNmktN4','W64uWQG+qa','Ex/cR8oiW4e','wmk7rb/dSW','W644WQyYvW','F8k7W5KtWP4','W4RdMgDcWQC','W7CpDgBcMW','tmooW7dcLtK','EmkBd8kWWQq','W4VdOxFcJmofWPW9rdFdQSoF','isPnoZqTW4dcNHfjpSo5','t8oYnmkkW5a','CSkqW40XWQu','ggHczs4','WO/cQIi','rLnPfvm','nCochSoM','u8kEamkyWQ8lW4tcPq','WOOFWPqEta','W5NcU2RdQ2u','EmkdcSkpWRa','Eu8UzKe','W4FdLLRcPmkx','WPtdJmkAuCkd','CSktEXVdOq','WQdcQtFdPW8','WPa+WQy6ta','p8kRmq','WRe2WO0pySo/','iWtdGdpcNSoZDmkw','bmoBWRNdVqq','WR4WW5hdSmoG','W6NdTubWWPW','W7FcO8k1WRfBWR4','WQ5jf1nL','vCkkW6zxwIRdOmoJ','FCo7W57cNsC','k17dL8kDya','tCoVW4hcMaO','j8oeWRddUWS','W7FdLgKUWQ4qnSo4x1pdVmk9h3K','u8kFEJu','m1tcGG','WRu5kq','bSokua','tw1NWP/dSG','W6tdOMFcKmk9oh3cHmkuWO7dPai','W4tdVmoEimkY','yCo9iCkgW5VdNLpdLMJdGG','oCkrW5BcUSkQ','WPRdGmkRW7JdKWO','m8oTWOpdUWK','DuvEWP4Y','xmo2W4tcM3RcPG','WOhdSmoWW6nCWRWFWPxcGCoqWOeG','hv/dLCkksCo4WP7dOZNdRG','WPxcJSk8W5z3','WOJcVSkuW5K','W6pcMmon','WO8sW6hdNSoNWQRdHW','vCkVW7mLWRG','kH/dNmo1','W7FdHe8fWOa','D2TrWRRdVG','W7RdQwlcGmoz','fcddH8oorwy0','W6rxwConD8osEsC','fSkZW4ZcVCkj','W5hdQwCJWPu','qfjma0S','tuZdQaqz','uSkyEJxdJaldSW','W6e4WRS0CG','D04hrx8','mCkKW6buzG','WR5umSk3WRu','cxBdGmk5Ca','i1/dMdi6','W4LxW6ldMSoSWQ3dNrzlW7iLWOFdSCkep8knEa8qWRBdVSoiW7RdPCocBCoLWOhcImkTW4BdGmo6WPu5pwn6u8koiCoEp29bWQr9','kYpcIatdL8oUW5rNW7FdPConW4NdOa','W6ZdKu7cHCkr','WOZcQJxdUmkvW5a','W7JdGeVcKSkD','xmohW7mcW5W','W5RdHmkLW6VdTHFdTSo8','WR7dMCkdW6ddTG','WRtcHSkuW5n0','W7zAwSoG','wSkgBJxdMIK','A2VdLLNcKq','CepdNbJcP8ovzmkRoCo5fSku','eCkrgKZdLq','WRlcJX8oaYa','CKnnWOhdLIe','WP3dMCkcW4NdTa','cSkai1ldIq','vhxcKmouW78','jCkxW4TptG','q8obaCkvW4q','y3PVWPVdVW','DhtdMvhcKCk2WO9S','pmocxmoYWP8'].concat((function(){return['WRrspmk9WRagWPaC','wNPzbNu','W6elBLJcHa','Ex/dNNxcK8k6WO52W77dQSoUW7tdRCksWOBdGG','W7S5WQmLE8k3rtVcU8kM','WRhcGCkLW4Lb','c2ldTtae','WOVcQsS','jXtdTSoHWRC','WQfAkx0','WOfaa2Tz','WP9djvTn','fSkrW4BcUbG','E1WEANW','W591WPz3WPm','h8oEWPVdMtW','jf/dPSkfya','WOmWWRqhwa','WPldP8krySkoWPW','WOOtW7hdVmoIWQFdHXe','E0/dVfZcHG','W7BdTSoKdSkK','wmk7emkRWQ0','WRi3WP47tq','WQXPovXf','W5Xdtmo0vG','W5uFWOS8FW','W7hdNSo2cSkz','aSkgW7lcPry','WP/cR8kfW45HzSk/WQFdStq','WONcTCki','WRtcQcuJcG','j2ddOSkRDa','W6b3WRHyWOm','C1NcICoLW5WBvHj5e3ldVapdK8kb','mCkIW7xcOmkCFYXMWOLNWQRcUbG','W6BdKNmzWPm','amomWPZdPdq','kmozgCoqWPC','W6bZWPSuzCoJW75QW6mdW7b3WOpdQ8ocm8kVexNcGHm1W6Gses3dOmoWtSkdzgj6W4lcTtpdRYNdLrlcKxRcR8kYWPtdKdRcGHFdMCkYFmkvWRpcJaldHhvZF8ooA8kzWQ99W742qmodW6GhcmkUWP/cPmoAWPfHWP8','zNX4WRhdUG','WRzdkSkmWRKjWPC7WP5ybq','W6pdNmoLjmkU','tmkVW7KQWPK','DCkMttRdGW','W7ZcOCoXWOFcSW','WQqUnNHhWO/cOq','vvjgp0e','sNFdNKNcQG','W5RcTCoQWOBcRG','m1JcK8oHW4a','WQq8WQCJwCo4qJBcM8kGWORcUCk0WRTeWRRcNXPWW5HGp8oqjMHeWOSdFSkrr8oqzZ9wWQVcU2qZfL0LW6eyWQlcR8o1WR3dRwaXdCoil8ogBCoIWPRdUSkWtHpdQCkYW5BdGSkNW4/dJGzSWOvNiwJcHmoWW5yNWOhcM8oAiSoxWQS','W5JdKKBcMSkx','W58YWOqaBG','W4r6sSo5tq','WPRcGSk8W5LO','zKXnWP8ukCoiBdHH','DmkBW5WG','b8kAW5hcQq','CmkBW5mJWRHQ','W5VdH3JcUCkj','A2jWWQBdTa','WPqyWR0ADG','W70NreVcGq','umkcW5j1W6a','Cfza','zuhdNXZcKa','ChaBBq','y255WPRdGq','W6mFy1pcOa','pCk3W4bLDa','WQjzhwLj','B8o6eCk2W7u','W5hdRx3cJSoEW44','qCo2jSkQW4a','pCk2W4JcRaS','W53cVu3dUxu','pq7dJCoIWRFdNq','s17dKgBcTG','WRCeeu1N','WOmEW7hdMG','W7a4WQyY','W4/dOgfg','whRcQCovW7G','F8ksWQ5JW4C','mCkYW6VcJSke','pmoHWQFdMYC','W7dcJbSkhZa','W6xdTxW','wSkocCk3','fmkZCSo9WRC','WRSIWRGera','gSknvSobWPG','W5pdTmoBASoEWPlcGXddO8oHwM3dR8kVWPhdM8oaW5XL','yNCkrea','ESkXtZZdLW','la/dN8oFAa','WQm+n35qWO7cRmoOW4dcJmoL','BNaABgi','nXxdQCo9WOBdNCku','W5/dVhjmWPf6','umouW5/cMHu','ggNdTtGj','sSkYWRLeW7a','WPxcQCkaW5LArSk9','WOX9hCkoWR0','CCk6na','W6KeWPeaEq','DvNdKGFcP8osyCk8o8oI','uCkIW4LPW5BcTq89CCoYW74','W5VdPhZcHSoy','o20wEh4','W7K1WQyuvmk5uI0','dvddOayPwZ9+ySkJ','W4JcKmkEW5ldKWFdK8oc','gSkUleZdPa','D8o5W5pcMZtdNCka','W71jWQ11WRu','xCozW4qDW73cQCo8','o2JdJLhcL8kR','W43dV1RcS8oS','WR/cUfpcO8ofdtBdN8o/W5RdVenY','WQVdGxWFWQPiDmkMvf/dJSkTjhJcQNa','a8kPW4D+sW','W4xdKmodh8ko','W6ddGSoaaCk0','WOqrWPK6zW','qCksc8kS','n2tdJCk7sW','WOdcPJldSG','tSoxW7NcG0CvrbDnWRpdNJpdPG','W7S2DMJcIa','W61AwCoR','yCkNmCo5W6hdMHDshCkRbq/cGMdcMSoOW7u','W7zzWPfR','umoMcSk3W48','WORdVSkqFSkm','W7aUrgdcKaK','gSkMW4/cNSkB','fCkngLldLq','W6hdHCo9aSk1nKpcQvBdGmokpa','CgPoWR/dSG','WO/cT8kiW5vw','ceVdLJe9','WPVcQIi','F37dJNxcICk6WO1NW5ZdT8oFW7NdGCky','W6pcLmkKWOeB','b1tdMCkbFW','WRmIiMi','lSoEhmo9','zebiWQ47j8oFEG','CCkFW4KNWQq','k2RdO8kLFW','WPJdINpdIgi4j8kSWRDcrqGJbmo3W5PehmkwWPjdWPxdOmooWP4rgmofhHZcI13cKG','WOtdUSknE8kOWOBdLb7cK8oYcNq','uCkSDaRdKa','BSo2W4xcJsK','gmkIW7dcVmk4','W4ZcJMRdNNC','E005zg4','hSk1W7hcJmkf','zLddGqBcGq','iCoRiCoNWPm','W6FcKCoqWOJcGSk7','WQqHWOmqqSo/W7CLWOjDWQqI','W5/cTmkqW51qFq','W5hcPSkjWRCP','dsddL8oPCa','zmoKW6mDW7C','WQvVpCkQWPe','WRyuWRGNua','e8oGgSoZWR0','oCkSW7XZFa','W4unDhxcPG','rv13WP/dLW','WOhdHCk4wCkS','cSosWQnzW7qwW6VcLa','BSoHkSkoW6ddUvtdSKRdGsZcPq','wMDpWRZdPq','WPT7hCkiWPm','uSoeW7C9W5i','ELtdNrlcKmov','W5lcKmkdWRKJ','W5NdHNdcNmop','FL9thui','aSkCxCoTWRu','sSkGfmk8WO4','W59OWPz9WQi','zSkwemkXWPJdHYqWWQaHqt7NU5pNUiD8dmkVkW','W6tcMCoQWRBcLW','FCo/W5BcJa/dVCkcwSkVWRK','m8k1W7FcQmk0Dq','WR/dP8kRW4xdKq','W77dGMtcSCoR','nmkKW4rNxa','sCkOW7jAW6hcJG','W7/dQwdcJmkCWPi','W7bLW5Xnm8kGW7CuWPjNWOus','uxZdVf7cJG','FSo6imkhW4W','W5n4BmoPBa','WPJcOZFdRG','W4BcSSkQWR0z'];}()));}()));}());_0x522a=function(){return _0x47a9db;};return _0x522a();};var version_ = 'jsjiami.com.v7';


  /*解码脚本结束*/
  globalThis.__kankanDecode1 = (typeof Decode1 !== "undefined") ? Decode1 : null;
  globalThis.__kankanDecode2 = (typeof Decode2 !== "undefined") ? Decode2 : null;
})();

/* 看看记 kankanji.pro 影视模块
 * 全部使用第八条列出的基础 host API，ES5 写法，同步。
 * 站点自建 robot.php 人机校验：会话级，模块自动过盾并持久化 cookie。
 */
(function () {
  "use strict";

  // 1.0.4 自动获取最新地址：单线复用，失败切换；发布页 kankanji.vip 兜底抓最新站址，
  // 成功页面/重定向收割同族域名（maccms 配置 url/wapurl、kankanji.* 链接），CDN 域名自学习记录。
  var SEED_BASES = [
    "https://www.kankanji.pro",
    "https://www.kankanji.cc",
    "https://www.kankanji.fun",
    "https://www.kankanji.me"
  ];
  var PUBLISH_BASES = ["https://www.kankanji.vip", "https://kankanji.vip"];
  var BASE = SEED_BASES[0];
  var UA = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
  var STATE_KEY = "kankanji_cookie_v1";
  var LINE_KEY = "kankanji_line_v104";
  var lineState = null; // {base, pool:[], cookies:{host:cookie}, cdn:[], ts}
  function loadLineState() {
    if (lineState) return lineState;
    lineState = { base: "", pool: [], cookies: {}, cdn: [], ts: 0 };
    var raw = "";
    try { if (host.cacheGet) raw = str(host.cacheGet(LINE_KEY)); } catch (e) {}
    if (!raw) { try { raw = str(host.loadState(LINE_KEY)); } catch (e2) {} }
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === "object") {
          lineState.base = str(o.base);
          if (o.pool && o.pool.length) lineState.pool = o.pool;
          if (o.cookies) lineState.cookies = o.cookies;
          if (o.cdn && o.cdn.length) lineState.cdn = o.cdn;
          lineState.ts = Number(o.ts) || 0;
        }
      } catch (e3) {}
    }
    // 旧版单 cookie 迁移（原站 pro）
    if (!lineState.cookies["www.kankanji.pro"]) {
      try {
        var old = str(host.loadState(STATE_KEY));
        if (old && old.charAt(0) !== "{") lineState.cookies["www.kankanji.pro"] = old;
      } catch (e4) {}
    }
    if (lineState.base && /^https:\/\/[a-z0-9.-]+$/i.test(lineState.base)) BASE = lineState.base;
    return lineState;
  }
  function saveLineState() {
    if (!lineState) return;
    lineState.base = BASE;
    lineState.ts = Date.now();
    var raw = "";
    try { raw = JSON.stringify(lineState); } catch (e) { return; }
    try { if (host.cacheSet) host.cacheSet(LINE_KEY, raw, 30 * 24 * 3600 * 1000); } catch (e2) {}
    try { host.saveState(LINE_KEY, raw); } catch (e3) {}
  }
  function hostOf(url) {
    var m = /^https?:\/\/([^\/?#]+)/i.exec(str(url));
    return m ? m[1].toLowerCase() : "";
  }
  function normalizeBase(hostname) {
    var h = str(hostname).toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
    if (!/^(www\.)?kankanji\.[a-z]{2,}$/.test(h)) return "";
    if (h.indexOf("www.") !== 0) h = "www." + h;
    return "https://" + h;
  }
  function addToPool(base) {
    if (!base) return false;
    loadLineState();
    if (lineState.pool.indexOf(base) >= 0 || SEED_BASES.indexOf(base) >= 0) return false;
    lineState.pool.push(base);
    if (lineState.pool.length > 20) lineState.pool = lineState.pool.slice(-20);
    return true;
  }
  // 从成功页面/重定向收割同族域名
  function harvest(body, finalUrl) {
    var changed = false;
    var b = str(body);
    var m;
    var re1 = /"(?:url|wapurl)"\s*:\s*"((?:www\.)?kankanji\.[a-z]{2,})"/gi;
    while ((m = re1.exec(b)) !== null) { if (addToPool(normalizeBase(m[1]))) changed = true; }
    var re2 = /https?:\/\/((?:www\.)?kankanji\.[a-z]{2,})(?=[\/"'\s<>]|$)/gi;
    while ((m = re2.exec(b)) !== null) {
      var nb = normalizeBase(m[1]);
      if (nb && nb !== "https://www.kankanji.vip" && addToPool(nb)) changed = true;
    }
    var fb = normalizeBase(hostOf(finalUrl));
    if (fb && fb !== "https://www.kankanji.vip" && addToPool(fb)) changed = true;
    if (changed) saveLineState();
  }
  function learnCdn(url) {
    var h = hostOf(url);
    if (!h) return;
    loadLineState();
    if (lineState.cdn.indexOf(h) < 0) {
      lineState.cdn.push(h);
      if (lineState.cdn.length > 50) lineState.cdn = lineState.cdn.slice(-50);
      saveLineState();
    }
  }
  function candidateBases() {
    loadLineState();
    var out = [];
    var all = [BASE].concat(lineState.pool).concat(SEED_BASES);
    for (var i = 0; i < all.length; i++) {
      if (all[i] && out.indexOf(all[i]) < 0) out.push(all[i]);
    }
    return out;
  }
  var CHARSET = "PXhw7UT1B0a9kQDKZsjIASmOezxYG4CHo5Jyfg2b8FLpEvRr3WtVnlqMidu6cN";

  var CATEGORIES = [
    { id: "new", name: "今日更新" },
    { id: "hot", name: "热榜" },
    { id: "1", name: "电影" },
    { id: "2", name: "剧集" },
    { id: "3", name: "综艺" },
    { id: "4", name: "动漫" }
  ];

  // ---------- 通用小工具 ----------
  function str(x) { return x === null || x === undefined ? "" : String(x); }
  function trim(s) { return str(s).replace(/^\s+|\s+$/g, ""); }
  function unescapeHtml(s) {
    return str(s)
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/&#039;/g, "'");
  }
  function decodeUni(s) {
    // 把 \uXXXX 序列还原成中文（player_aaaa / 页面里常见）
    return str(s).replace(/\\u([0-9a-fA-F]{4})/g, function (_, h) {
      try { return String.fromCharCode(parseInt(h, 16)); } catch (e) { return _; }
    });
  }
  function unescapeJs(s) {
    // JS 字符串里的 \" \\ \/ 还原
    return str(s).replace(/\\(["\\/])/g, "$1");
  }
  function abs(path) {
    var p = str(path);
    if (/^https?:\/\//i.test(p)) return p;
    if (p.charAt(0) !== "/") p = "/" + p;
    return BASE + p;
  }
  function idFrom(url) {
    var m = /\/video\/(\d+)\.html/i.exec(str(url));
    return m ? m[1] : "";
  }

  // ---------- base64（用宿主 API，goja 无 btoa/atob）----------
  function b64encodeBytes(bytes) {
    return host.base64Encode(bytes);
  }
  function b64decodeToBinary(b64) {
    var bytes = host.base64Decode(str(b64));
    // 逐字节转 latin1 字符串（atob 语义），供字符表解码使用
    var out = "";
    for (var i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i] & 0xff);
    return out;
  }
  function b64encodeUtf8(text) {
    return host.base64Encode(host.utf8Encode(str(text)));
  }

  // ---------- 过盾 ----------
  // 站点 encrypt：字符集内字符偏移 +3，两侧各插一个随机字符，最后 base64。
  // 逆运算在我们的解码里用 -3。
  function robotEncrypt(text) {
    var s = str(text);
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var idx = CHARSET.indexOf(s.charAt(i));
      var code = idx < 0 ? s.charAt(i) : CHARSET.charAt((idx + 3) % 62);
      var n1 = Math.floor(Math.random() * 62);
      var n2 = Math.floor(Math.random() * 62);
      out += CHARSET.charAt(n1) + code + CHARSET.charAt(n2);
    }
    return b64encodeUtf8(out);
  }

  function cookieFromHeaders(headers) {
    if (!headers) return "";
    var vals = headers["Set-Cookie"] || headers["set-cookie"] || [];
    if (!vals || !vals.length) return "";
    var parts = [];
    for (var i = 0; i < vals.length; i++) {
      var c = str(vals[i]).split(";")[0];
      if (c) parts.push(c);
    }
    return parts.join("; ");
  }

  function getSavedCookie(base) {
    loadLineState();
    return str(lineState.cookies[hostOf(base || BASE)] || "");
  }
  function saveCookie(cookie, base) {
    if (!cookie) return;
    loadLineState();
    lineState.cookies[hostOf(base || BASE)] = cookie;
    saveLineState();
  }

  // 判断一段正文是否人机验证页
  function isVerifyPage(body) {
    return /人机验证|robot\.php|防火墙正在检查/i.test(str(body));
  }

  // 用某个 cookie 抓一个页面，返回 {body, cookie}
  function fetchWithCookie(url, cookie, method, body, headers) {
    var h = { "User-Agent": UA, "Accept-Language": "zh-CN,zh;q=0.9" };
    if (cookie) h["Cookie"] = cookie;
    if (headers) { for (var k in headers) if (headers.hasOwnProperty(k)) h[k] = headers[k]; }
    var req = {
      url: url,
      method: method || "GET",
      headers: h,
      timeoutMs: 20000,
      followRedirects: true,
      anyStatus: true
    };
    if (body) req.body = body;
    var res = host.fetch(req);
    var setCookie = cookieFromHeaders(res.headers);
    return {
      status: res.status || 0,
      body: str(res.body),
      setCookie: setCookie,
      url: str(res.url || url)
    };
  }

  var shieldDoneFor = ""; // 单实例内已过盾的 base（跨调用靠持久化 cookie）

  function isSitePage(body) {
    var b = str(body);
    return b.length > 8000 && !isVerifyPage(b) &&
      (b.indexOf("看看记") >= 0 || b.indexOf("/video/") >= 0 || b.indexOf("maccms") >= 0);
  }

  // 过盾（指定线路）：干净会话请求首页 → 提取动态 token → POST robot.php → 复验。
  // 成功返回 {cookie, body}，失败返回 null（供失败切换）。
  function passShield(base) {
    base = base || BASE;
    // 1) 先试该线路持久化 cookie
    var saved = getSavedCookie(base);
    if (saved) {
      var probe = fetchWithCookie(base + "/", saved, "GET", null, null);
      if (probe.setCookie) saveCookie(probe.setCookie, base);
      if (isSitePage(probe.body)) {
        shieldDoneFor = base;
        harvest(probe.body, probe.url);
        return { cookie: probe.setCookie || saved, body: probe.body };
      }
    }
    // 2) 干净会话过盾（robot.php 偶发超时，复验仍是验证页则重试，最多 3 次）
    for (var attempt = 0; attempt < 3; attempt++) {
      var first = fetchWithCookie(base + "/", "", "GET", null, null);
      if (!first.body) continue;
      var session = first.setCookie;
      var m = /token\s*=\s*encrypt\("([^"]+)"\)/.exec(first.body);
      if (!m) {
        if (isSitePage(first.body)) {
          shieldDoneFor = base;
          saveCookie(session, base);
          harvest(first.body, first.url);
          return { cookie: session, body: first.body };
        }
        continue;
      }
      var postBody = "value=" + encodeURIComponent(robotEncrypt(base + "/")) +
        "&token=" + encodeURIComponent(robotEncrypt(m[1]));
      var robot = fetchWithCookie(base + "/robot.php", session, "POST", postBody, {
        "Content-Type": "application/x-www-form-urlencoded",
        "Referer": base + "/",
        "Origin": base,
        "X-Requested-With": "XMLHttpRequest"
      });
      if (robot.setCookie) session = robot.setCookie;
      var check = fetchWithCookie(base + "/", session, "GET", null, { "Referer": base + "/" });
      if (check.setCookie) session = check.setCookie;
      if (isSitePage(check.body)) {
        shieldDoneFor = base;
        saveCookie(session, base);
        harvest(check.body, check.url);
        return { cookie: session, body: check.body };
      }
    }
    return null;
  }

  // 发布页兜底：过盾抓 kankanji.vip，提取最新站址加入线路池
  function discoverFromPublish() {
    var found = [];
    for (var i = 0; i < PUBLISH_BASES.length; i++) {
      var pub = PUBLISH_BASES[i];
      // 发布页本身也过同一套盾；临时借 passShield 逻辑但页面不是站点页，单独处理
      var body = "";
      var saved = getSavedCookie(pub);
      if (saved) {
        var r0 = fetchWithCookie(pub + "/", saved, "GET", null, null);
        if (r0.setCookie) saveCookie(r0.setCookie, pub);
        if (!isVerifyPage(r0.body) && r0.body.length > 3000) body = r0.body;
      }
      for (var attempt = 0; attempt < 3 && !body; attempt++) {
        var first = fetchWithCookie(pub + "/", "", "GET", null, null);
        if (!first.body) continue;
        if (!isVerifyPage(first.body) && first.body.length > 3000) { body = first.body; break; }
        var m = /token\s*=\s*encrypt\("([^"]+)"\)/.exec(first.body);
        if (!m) continue;
        var session = first.setCookie;
        var postBody = "value=" + encodeURIComponent(robotEncrypt(pub + "/")) +
          "&token=" + encodeURIComponent(robotEncrypt(m[1]));
        var robot = fetchWithCookie(pub + "/robot.php", session, "POST", postBody, {
          "Content-Type": "application/x-www-form-urlencoded",
          "Referer": pub + "/",
          "Origin": pub,
          "X-Requested-With": "XMLHttpRequest"
        });
        if (robot.setCookie) session = robot.setCookie;
        var check = fetchWithCookie(pub + "/", session, "GET", null, { "Referer": pub + "/" });
        if (check.setCookie) session = check.setCookie;
        if (!isVerifyPage(check.body) && check.body.length > 3000) {
          saveCookie(session, pub);
          body = check.body;
        }
      }
      if (!body) continue;
      var re = /https?:\/\/((?:www\.)?kankanji\.[a-z]{2,})(?=[\/"'\s<>]|$)/gi;
      var mm;
      while ((mm = re.exec(body)) !== null) {
        var nb = normalizeBase(mm[1]);
        if (nb && nb !== "https://www.kankanji.vip" && found.indexOf(nb) < 0) found.push(nb);
      }
      if (found.length) break;
    }
    for (var j = 0; j < found.length; j++) addToPool(found[j]);
    if (found.length) saveLineState();
    return found;
  }

  // 切换到下一条可用线路（验站成功才落地）；exclude 为已失败线路
  function switchLine(exclude) {
    var cands = candidateBases();
    var tried = {};
    if (exclude) tried[exclude] = true;
    for (var round = 0; round < 2; round++) {
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i];
        if (tried[c]) continue;
        tried[c] = true;
        var ok = passShield(c);
        if (ok) {
          BASE = c;
          saveLineState();
          return true;
        }
      }
      if (round === 0) {
        // 已知线路全挂：去发布页抓最新地址再试一轮
        var fresh = discoverFromPublish();
        cands = fresh.concat(candidateBases());
        if (!fresh.length) break;
      }
    }
    return false;
  }

  function rewriteToBase(url) {
    var u = str(url);
    var m = /^https?:\/\/[^\/?#]+([\/?#][\s\S]*)?$/i.exec(u);
    if (m && /kankanji\./i.test(hostOf(u))) return BASE + (m[1] || "/");
    return u;
  }

  // 抓页面：单线复用；盾失效重过盾；线路失败自动切换（发布页兜底）后重试
  function getPage(url, referer) {
    loadLineState();
    for (var round = 0; round < 3; round++) {
      var target = rewriteToBase(url);
      var ref = referer ? rewriteToBase(referer) : null;
      var cookie = "";
      if (shieldDoneFor === BASE && getSavedCookie(BASE)) {
        cookie = getSavedCookie(BASE);
      } else {
        var ok = passShield(BASE);
        if (!ok) {
          if (round < 2 && switchLine(BASE)) continue;
          return "";
        }
        cookie = ok.cookie;
        // 首页请求直接复用过盾时抓到的首页，避免重复请求
        if (/^https?:\/\/[^\/?#]+\/?$/.test(target) && ok.body) return ok.body;
      }
      var headers = ref ? { "Referer": ref } : null;
      var r = fetchWithCookie(target, cookie, "GET", null, headers);
      if (r.setCookie) saveCookie(r.setCookie, BASE);
      if (isVerifyPage(r.body)) {
        shieldDoneFor = "";
        var ok2 = passShield(BASE);
        if (!ok2) {
          if (round < 2 && switchLine(BASE)) continue;
          return "";
        }
        r = fetchWithCookie(target, ok2.cookie, "GET", null, headers);
        if (r.setCookie) saveCookie(r.setCookie, BASE);
      }
      var failed = !r.body || r.body.length < 300 || r.status === 0 || r.status >= 502 || isVerifyPage(r.body);
      if (failed) {
        if (round < 2 && switchLine(BASE)) continue;
        return r.body || "";
      }
      harvest(r.body, r.url);
      return r.body;
    }
    return "";
  }

  // ---------- 列表解析 ----------
  // 电影海报式条目：<a href="/video/ID.html" ... class="module-poster-item ...>
  // 搜索卡片式条目：<div class="module-card-item ..."><a href="/video/ID.html" ...>
  function parseList(html) {
    var items = [];
    var seen = {};
    var re = /<a\b[^>]*href="\/video\/(\d+)\.html"[^>]*>([\s\S]*?)<\/a>/gi;
    var m;
    while ((m = re.exec(html)) !== null) {
      var id = m[1];
      var block = m[2];
      if (seen[id]) continue;
      var title = "";
      var tmeta = /title="([^"]+)"/.exec(m[0]);
      if (tmeta) title = unescapeHtml(decodeUni(tmeta[1]));
      if (!title) {
        var tdiv = /module-(?:poster-item-title|card-item-title)[\s\S]*?<\/div>/.exec(block);
        if (tdiv) {
          var tt = /<a[^>]*>\s*<strong>([\s\S]*?)<\/strong>/.exec(tdiv[0]) ||
            /(?:module-poster-item-title|module-card-item-title)["']?[^>]*>([\s\S]*?)</.exec(tdiv[0]);
          if (tt) title = unescapeHtml(decodeUni(tt[1]).replace(/<[^>]+>/g, ""));
        }
      }
      if (!title) {
        var alt = /alt="([^"]+)"/.exec(block);
        if (alt) title = unescapeHtml(decodeUni(alt[1]));
      }
      title = trim(title.replace(/<[^>]+>/g, ""));
      if (!title || title === "load.gif") continue;

      var cover = "";
      var img = /data-original="([^"]+)"/.exec(block) || /src="(https?:\/\/[^"]+\.(?:jpg|png|webp))"/i.exec(block);
      if (img) cover = abs(unescapeHtml(img[1]));
      var note = /module-item-note">([\s\S]*?)<\/div>/.exec(block);
      var remark = note ? trim(note[1].replace(/<[^>]+>/g, "")) : "";
      var cat = /module-card-item-class">([\s\S]*?)<\/div>/.exec(block);
      var categoryName = cat ? trim(cat[1].replace(/<[^>]+>/g, "")) : "";

      seen[id] = true;
      items.push({
        id: host.dramaId(id),
        sourceId: id,
        source: host.source,
        title: title,
        cover: cover,
        remark: remark,
        categoryName: categoryName,
        tags: []
      });
    }
    return items;
  }

  // ---------- 分类列表 URL ----------
  // MacCMS show 路由：/show/{type}--------{page}---.html （page 在第 8 段）
  function showUrl(type, page) {
    var p = Math.max(1, Number(page) || 1);
    if (type === "new") return BASE + "/label/new.html";
    if (type === "hot") return BASE + "/label/hot.html";
    return BASE + "/show/" + type + "--------" + (p > 1 ? p : "") + "---.html";
  }

  function pageResult(html, expectFull) {
    var items = parseList(html);
    // hasMore：检查分页里有“下一页/末页”，且本页数量达到一屏
    var hasMore = false;
    if (/下一页|末页|module-page|a href="[^"]*---\d+---\.html"/.test(html)) {
      hasMore = items.length > 0;
    }
    if (expectFull) hasMore = false;
    return { items: items, hasMore: hasMore, warning: "" };
  }

  // ---------- 详情解析 ----------
  function parseDetail(html, sourceId) {
    var drama = {
      id: host.dramaId(sourceId),
      sourceId: sourceId,
      source: host.source,
      title: "",
      cover: "",
      desc: "",
      tags: []
    };
    // 标题：<div class="module-info-heading"><h1>片名</h1>  或  <h1><a>片名</a></h1>
    var heading = /module-info-heading[\s\S]{0,200}?<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    var h1 = heading || /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html);
    if (h1) drama.title = trim(unescapeHtml(decodeUni(h1[1].replace(/<[^>]+>/g, ""))));
    if (!drama.title) {
      var tm = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
      if (tm) drama.title = trim(tm[1].split(/[-–—]/)[0]);
    }
    // 封面
    var cover = /module-item-pic[\s\S]*?data-original="([^"]+)"/.exec(html) ||
      /data-original="([^"]+)"[^>]*alt="[^"]*"/.exec(html);
    if (cover) drama.cover = abs(unescapeHtml(cover[1]));

    // 简介：module-info-introduction 或 description meta
    var intro = /module-info-introduction[\s\S]*?<\/div>\s*<\/div>/i.exec(html);
    var desc = "";
    if (intro) {
      var dt = /module-info-item-content">([\s\S]*?)<\/div>/.exec(intro[0]);
      if (dt) desc = dt[1];
      if (!desc) desc = intro[0];
    }
    if (!desc) {
      var meta = /<meta[^>]*name="description"[^>]*content="([^"]+)"/i.exec(html) ||
        /<meta[^>]*content="([^"]+)"[^>]*name="description"/i.exec(html);
      if (meta) desc = meta[1];
    }
    drama.desc = trim(unescapeHtml(decodeUni(desc.replace(/<[^>]+>/g, " ")))).replace(/\s+/g, " ");

    // 年份 / 分类标签
    var year = /\/show\/2-----------(\d{4})\.html/.exec(html);
    if (year) drama.year = year[1];
    var tagLinks = /module-info-tag-link[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/g;
    var tags = [];
    var mm;
    while ((mm = tagLinks.exec(html)) !== null) {
      var t = trim(unescapeHtml(decodeUni(mm[1].replace(/<[^>]+>/g, ""))));
      if (t && tags.indexOf(t) < 0 && t.length < 20) tags.push(t);
    }
    // 详情 vod_class 里的类型
    var classMeta = /"vod_class":"([^"]+)"/.exec(html);
    if (classMeta) {
      var cs = decodeUni(classMeta[1]).split(/[,，\/|]/);
      for (var i = 0; i < cs.length; i++) {
        var ct = trim(cs[i]);
        if (ct && tags.indexOf(ct) < 0 && tags.length < 12) tags.push(ct);
      }
    }
    drama.tags = tags;
    if (tags.length) drama.categoryName = tags[0];

    // 线路：module-tab-item tab-item href="/play/ID-LINE-1.html"，文本为线路名
    var lines = [];
    var seenLine = {};
    var m2;
    var lre = /href="\/play\/(\d+)-(\d+)-1\.html"[^>]*>([\s\S]*?)<\/a>/gi;
    while ((m2 = lre.exec(html)) !== null) {
      var lineNo = m2[2];
      if (seenLine[lineNo]) continue;
      seenLine[lineNo] = true;
      var lname = trim(m2[3].replace(/<[^>]+>/g, ""));
      lname = lname.replace(/\d+$/, "");
      lines.push({ no: lineNo, name: lname || ("线路" + lineNo) });
    }
    if (!lines.length) lines.push({ no: "1", name: "默认" });

    // 每条线路的分集（按线路分组，取第一个线路为默认）
    var chaptersByLine = {};
    var cre = /href="\/play\/(\d+)-(\d+)-(\d+)\.html"[^>]*>([\s\S]*?)<\/a>/gi;
    while ((m2 = cre.exec(html)) !== null) {
      var sid = m2[1], ln = m2[2], ep = m2[3];
      if (sid !== String(sourceId)) continue;
      if (!chaptersByLine[ln]) chaptersByLine[ln] = [];
      var epTitle = trim(m2[4].replace(/<[^>]+>/g, ""));
      if (!epTitle) epTitle = "第" + ep + "集";
      var exists = false;
      for (var k = 0; k < chaptersByLine[ln].length; k++) {
        if (chaptersByLine[ln][k]._ep === ep) { exists = true; break; }
      }
      if (exists) continue;
      chaptersByLine[ln].push({
        id: host.chapterId(sourceId, ln + "-" + ep),
        title: epTitle,
        videoUrl: "",
        pageUrl: BASE + "/play/" + sid + "-" + ln + "-" + ep + ".html",
        _ep: ep
      });
    }

    // 选默认线路：条目数最多的那条（通常最全）
    var bestLine = lines[0].no, bestCount = -1;
    for (var li = 0; li < lines.length; li++) {
      var cnt = (chaptersByLine[lines[li].no] || []).length;
      if (cnt > bestCount) { bestCount = cnt; bestLine = lines[li].no; }
    }
    var chapters = chaptersByLine[bestLine] || [];
    // 按集号数字排序
    chapters.sort(function (a, b) {
      return (parseInt(a._ep, 10) || 0) - (parseInt(b._ep, 10) || 0);
    });
    for (var ci = 0; ci < chapters.length; ci++) {
      delete chapters[ci]._ep;
    }
    if (!chapters.length) {
      chapters.push({ id: host.chapterId(sourceId, "1"), title: "暂无分集", videoUrl: "" });
    }
    drama.channelName = lines.length ? (function () {
      for (var z = 0; z < lines.length; z++) if (lines[z].no === bestLine) return lines[z].name;
      return "";
    })() : "";
    return { drama: drama, chapters: chapters };
  }

  // ---------- 播放解析 ----------
  // Decode2：base64 解码后，从索引1起每3取1，字符表反向偏移3
  function decodeUrl(encUrl) {
    var binary = b64decodeToBinary(encUrl);
    var out = "";
    var i = 1;
    while (i < binary.length) {
      var c = binary.charAt(i);
      var idx = CHARSET.indexOf(c);
      out += idx < 0 ? c : CHARSET.charAt((idx - 3 + 62) % 62);
      i += 3;
    }
    return out;
  }

  // 从播放页提取 player_aaaa 对象的关键字段
  function parsePlayerData(html) {
    var i = html.indexOf("player_aaaa=");
    if (i < 0) return null;
    var start = html.indexOf("{", i);
    if (start < 0) return null;
    // 括号配对提取完整 JSON
    var depth = 0, inStr = false, esc = false, end = -1;
    for (var p = start; p < html.length; p++) {
      var c = html.charAt(p);
      if (inStr) {
        if (esc) { esc = false; continue; }
        if (c === "\\") { esc = true; continue; }
        if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') { inStr = true; continue; }
      if (c === "{") depth++;
      else if (c === "}") { depth--; if (depth === 0) { end = p + 1; break; } }
    }
    if (end < 0) return null;
    var raw = html.slice(start, end);
    var obj = null;
    try { obj = JSON.parse(raw); } catch (e) {
      try { obj = JSON.parse(unescapeJs(raw)); } catch (e2) { return null; }
    }
    return obj;
  }

  function resolveMedia(task) {
    try {
      return resolveMediaOnce(task);
    } catch (e) {
      // 当前线路播放失败：切下一条线路（发布页兜底）重试一次
      if (switchLine(BASE)) return resolveMediaOnce(task);
      throw e;
    }
  }

  function resolveMediaOnce(task) {
    loadLineState();
    var chapter = (task && task.chapter) || {};
    var pageUrl = rewriteToBase(str(chapter.pageUrl || chapter.videoUrl || ""));
    if (!pageUrl) throw new Error("缺少播放页地址");
    // 抓播放页
    var html = getPage(pageUrl, BASE + "/");
    var pd = parsePlayerData(html);
    if (!pd) throw new Error("无法解析播放数据");
    var encUrl = str(pd.url || "");
    if (!encUrl) throw new Error("播放数据为空");
    // encrypt==2 时页面用 base64decode；本站实际用 decodeUrl（atob + 字符表）
    var target = encUrl;
    if (pd.encrypt === 1) {
      target = decodeURIComponent(encUrl);
    }
    // POST kkjplay/api.php 取加密直链
    var apiUrl = BASE + "/kkjplay/api.php";
    var postBody = "vid=" + encodeURIComponent(target);
    var h = {
      "User-Agent": UA,
      "Content-Type": "application/x-www-form-urlencoded",
      "Referer": pageUrl,
      "Origin": BASE,
      "X-Requested-With": "XMLHttpRequest"
    };
    var cookie = getSavedCookie(BASE);
    if (cookie) h["Cookie"] = cookie;
    var res = host.fetch({
      url: apiUrl, method: "POST", headers: h, body: postBody,
      timeoutMs: 20000, anyStatus: true, followRedirects: true
    });
    var text = str(res.body);
    var apiCookie = cookieFromHeaders(res.headers);
    if (apiCookie) saveCookie(apiCookie, BASE);
    var data = null;
    try { data = JSON.parse(text); } catch (e) { throw new Error("解析播放接口失败"); }
    if (!data || data.code !== 200 || !data.data) {
      throw new Error(str(data && data.message || "播放地址已失效"));
    }
    var enc = str(data.data.url || "");
    var urlmode = Number(data.data.urlmode || 0);
    var finalUrl = "";
    if (enc.indexOf("http") === 0) {
      finalUrl = enc;
    } else {
      // 站点有两套解码：urlmode=1 用 Decode1(md5 异或 + 双字母表)，其余用 Decode2(每3取1)。
      // 两个解码器来自内嵌的站方脚本，经 goja 实测可用。
      try {
        var dec = urlmode === 1
          ? (globalThis.__kankanDecode1 && globalThis.__kankanDecode1.get)
          : (globalThis.__kankanDecode2 && globalThis.__kankanDecode2.get);
        if (dec) {
          finalUrl = str(dec.call(urlmode === 1 ? globalThis.__kankanDecode1 : globalThis.__kankanDecode2, enc));
        }
      } catch (e) { finalUrl = ""; }
      if (!/^https?:\/\//i.test(finalUrl)) {
        // 兜底：老算法（部分线路仍返回 Decode2 密文）
        try { finalUrl = decodeUrl(enc); } catch (e2) { finalUrl = ""; }
      }
    }
    if (!/^https?:\/\//i.test(finalUrl)) throw new Error("无法解出播放直链");
    // CDN 域名自学习：记录新播放/封面域名（manifest 宽通配放行，记录供排查与后续收紧）
    learnCdn(finalUrl);
    if (data.data.poster) learnCdn(str(data.data.poster));
    var media = {
      url: finalUrl,
      referer: BASE + "/",
      quality: 0
    };
    // 附加热榜/封面信息（可选，不填不影响播放）
    if (data.data.poster) media.poster = str(data.data.poster);
    return host.prepareWebMedia ? host.prepareWebMedia(media, host.source) : media;
  }

  // ---------- 导出 ----------
  function validCategory(category) {
    var c = category === null || category === undefined ? "" : String(category);
    if (c === "") return true;
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].id === c) return true;
    return false;
  }

  function categories(force) {
    return CATEGORIES.slice();
  }

  function catalogPage(page, category) {
    var c = category === null || category === undefined ? "" : String(category);
    if (!c) c = "new";
    var p = Math.max(1, Number(page) || 1);
    var url = showUrl(c, p);
    var html = getPage(url, BASE + "/");
    var full = (c === "new" || c === "hot");
    return pageResult(html, full);
  }

  function search(page, query) {
    var q = trim(query);
    if (!q) return { items: [], hasMore: false, warning: "" };
    var p = Math.max(1, Number(page) || 1);
    var path = "/search/" + encodeURIComponent(q) + "-------------" +
      (p > 1 ? p : "") + ".html";
    // 站点的搜索路由：/search/{词}-------------.html ，页码拼在尾部横杠后（实测第一页无页码）
    var url = BASE + path;
    var html = getPage(url, BASE + "/");
    if (/System Error|搜索结果/.test(html) && html.indexOf("/video/") < 0) {
      return { items: [], hasMore: false, warning: "" };
    }
    var result = pageResult(html, true);
    // 搜索结果页卡片一条 20 条，超过则有下一页
    if (result.items.length >= 20) {
      // 试探下一页是否不同
      var url2 = BASE + "/search/" + encodeURIComponent(q) + "-------------2.html";
      var html2 = getPage(url2, url);
      var ids2 = parseList(html2);
      if (ids2.length && ids2[0].sourceId !== result.items[0].sourceId) result.hasMore = true;
      else result.hasMore = false;
    }
    return result;
  }

  function detail(sourceId) {
    var sid = str(sourceId || "");
    if (!sid) throw new Error("缺少剧集 ID");
    var html = getPage(BASE + "/video/" + sid + ".html", BASE + "/");
    if (html.indexOf("/play/") < 0 && html.length < 2000) throw new Error("详情页面无法访问");
    return parseDetail(html, sid);
  }

  module.exports = {
    validCategory: validCategory,
    categories: categories,
    catalogPage: catalogPage,
    search: search,
    detail: detail,
    resolveMedia: resolveMedia
  };
})();
