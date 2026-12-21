// The glint and three-banded lid share the header's small pixel grid.
export function Treasure({open}:{open:()=>void}){
 return <button type="button" className="ar-icon af-rewards" aria-label="Rewards" aria-haspopup="dialog" onClick={open}>
  <svg viewBox="0 0 36 32" width="34" height="30" fill="none" aria-hidden="true">
   <path d="M4 14H32V29H4Z" fill="#522332" stroke="#1a0c21" strokeWidth="2" strokeLinejoin="round"/>
   <path d="M5 18H31V24H5Z" fill="#cc4934"/>
   <path d="M6 18H30V20H6Z" fill="#f27942"/>
   <path d="M5 19H31" stroke="#7c2330"/>
   <path d="M5 25H31V28H5ZM6 17H10V26H6ZM26 17H30V26H26Z" fill="#f6a42d"/>
   <path d="M6 18H8V25H6ZM26 18H28V25H26ZM5 25H31V26H5Z" fill="#ffe191"/>
   <g className="af-lid">
    <path d="M3 17V10L7 6H29L33 10V17Z" fill="#8c2d25" stroke="#210d22" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M4 11L8 7H28L32 11V14H4Z" fill="#cf4b2c"/>
    <path d="M5 11L8 7H28L31 11ZM4 14H32V17H4Z" fill="#ffad2f"/>
    <path d="M4 11L8 7H28L32 11V12H4Z" fill="#fc7640"/>
    <path d="M7 14V10L10 7H14L11 10V14ZM25 14V10L22 7H26L29 10V14Z" fill="#ffbd40"/>
    <path d="M8 7H28V8H8ZM10 8H14L12 10H8ZM23 8H27L29 10H25ZM4 14H32V15H4Z" fill="#ffecaa"/>
   </g>
   <path d="M13.5 14.5H22.5V20.5L20.5 22.5H15.5L13.5 20.5Z" fill="#ffd65c" stroke="#6b2c23" strokeWidth="1.6"/>
   <path d="M14 15H22V16H14Z" fill="#fff3b8"/>
   <path d="M16 17H20V19H19V21H17V19H16Z" fill="#3b1933"/>
   <path className="af-glint" d="M29 0L30.2 3.8L34 5L30.2 6.2L29 10L27.8 6.2L24 5L27.8 3.8Z" fill="#fff3bf"/>
  </svg>
  <span aria-hidden="true">Rewards</span>
 </button>
}
