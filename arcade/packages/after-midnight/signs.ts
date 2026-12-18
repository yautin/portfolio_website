import * as T from 'three'

/** Fictional destination signs and broadcast station idents. */
export function signAtlas(){
  const atlas=document.createElement('canvas')
  atlas.width=2048
  atlas.height=2048
  const ctx=atlas.getContext('2d')!
  const names=[
    ['South Ferry','南碼頭'],['Tin Wan Bay','天灣'],['Harbour Link','海港大橋'],['East Pier','東碼頭'],
    ['Market Road','街市道'],['Central Station','中央站'],['North Gate','北門'],['Clock Tower','鐘樓'],
    ['Victoria Ridge','維多利亞山脊'],['Summit','山頂'],['Cloud Pass','雲峰道'],['Hill View','景峰'],
    ['Tunnel','隧道'],['Midnight FM','午夜電台'],['Last call','尾班車'],['FINISH','終點']
  ]
  names.forEach(([en,zh],i)=>{
    ctx.save()
    ctx.translate(i%4*512,Math.floor(i/4)*256)
    const radio=i>=13&&i<=14
    ctx.fillStyle=radio?'#281d51':i===15?'#f7ad57':i===12?'#295184':'#0c5957'
    ctx.fillRect(0,0,512,256)
    ctx.strokeStyle=ctx.fillStyle=i===15?'#200f20':'#fffbef'
    ctx.lineWidth=5
    ctx.beginPath()
    ctx.roundRect(9,9,494,238,12)
    ctx.stroke()
    ctx.font='bold 57px Helvetica, sans-serif'
    ctx.fillText(en,27,80,444)
    ctx.font='bold 45px sans-serif'
    ctx.fillText(zh,30,146)
    ctx.lineWidth=10
    if(radio){
      ctx.fillStyle='#ff9952'
      for(let j=0;j<45;j++){
        const value=(.52+.44*Math.sin(j*.6)*Math.cos(j*5.15))*70
        ctx.fillRect(30+j*10,201-value*.5,6,value)
      }
    }else{
      ctx.fillStyle='#ffcf54'
      ctx.beginPath()
      ctx.roundRect(382,106,90,108,17)
      ctx.fill()
      ctx.fillStyle='#18273b'
      ctx.font='bold 58px Helvetica, sans-serif'
      ctx.textAlign='center'
      ctx.fillText(i===15?'F':String(i+1),427,181)
      ctx.beginPath()
      ctx.moveTo(102,163);ctx.lineTo(102,224)
      ctx.moveTo(69,191);ctx.lineTo(102,224);ctx.lineTo(135,191)
      ctx.stroke()
      ctx.fillStyle=ctx.strokeStyle
      ctx.font='bold 32px Helvetica, sans-serif'
      ctx.fillText(i===15?'RADIO 86':i===12?'LIGHTS':'EXPRESS',245,208)
    }
    ctx.restore()
  })
  const texts=['午夜電台','海港廣場','金龍茶樓','星光戲院']
  const inks=['#ff8878','#9cffff','#ffde76','#d4a1ff']
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    ctx.save()
    ctx.translate(512*j,1024+i*256)
    ctx.scale(2,1)
    ctx.fillStyle='#19152e'
    ctx.fillRect(0,0,256,256)
    ctx.fillStyle=inks[i]
    ctx.font='700 194px sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText(texts[i][j],128,121)
    ctx.restore()
  }
  const texture=new T.CanvasTexture(atlas)
  texture.anisotropy=4
  return texture
}
