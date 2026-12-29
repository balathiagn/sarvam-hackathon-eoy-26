export function Illustration() {
  return (
    <svg className="scene" viewBox="0 0 570 380" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2=".35" y2="1">
          <stop stopColor="#f8ce75" />
          <stop offset="1" stopColor="#ffeab3" />
        </linearGradient>
        <pattern
          id="hatch"
          width="6"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(30)"
        >
          <path d="M1 0V9" stroke="#2d6e59" opacity=".22" />
        </pattern>
        <pattern id="grain" width="3" height="3" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".42" fill="#8a6120" opacity=".25" />
        </pattern>
      </defs>
      <circle cx="311" cy="212" r="169" fill="url(#sky)" />
      <circle cx="311" cy="212" r="169" fill="url(#grain)" />
      <g stroke="#43846c" opacity=".4">
        <path d="M0 333Q134 242 302 279T604 151M0 347Q134 256 302 293T604 165M0 361Q134 270 302 307T604 179M0 375Q134 284 302 321T604 193" />
      </g>
      <path d="M5 388Q136 271 258 300T586 222V388" fill="#b6d3bb" />
      <path d="M5 388Q136 271 258 300T586 222V388" fill="url(#hatch)" />
      <path d="M144 390Q304 369 393 309T602 283V398Z" fill="#6aa58c" />
      <g
        stroke="#215649"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M395 371Q490 308 507 171M475 274Q503 224 548 236M472 277Q441 240 455 198" />
        <path
          fill="#367561"
          d="M490 237Q467 157 525 129Q536 177 490 237ZM474 273Q508 209 564 231Q537 271 474 273ZM465 298Q413 268 427 208Q467 237 465 298Z"
        />
        <path
          fill="#185244"
          d="M442 330Q505 258 560 289Q502 343 442 330ZM193 379Q135 285 44 270Q80 341 193 379ZM163 340Q97 285 107 194Q165 230 163 340Z"
        />
        <path
          stroke="#c8e1bc"
          strokeWidth="1.2"
          d="M502 194l13-43m-30 115 51-29m-78 89 78-34m-83-28-19-42M72 290l71 52m6-31-32-95"
        />
        <g transform="rotate(11 310 250)">
          <rect
            x="210"
            y="83"
            width="224"
            height="305"
            rx="12"
            fill="#1b5649"
          />
          <rect
            x="218"
            y="77"
            width="223"
            height="305"
            rx="12"
            fill="#83bda5"
          />
          <rect
            x="228"
            y="87"
            width="203"
            height="285"
            rx="6"
            fill="url(#hatch)"
          />
        </g>
        <g transform="rotate(-8 275 222)">
          <path d="M165 94Q165 83 176 83H341L397 140V380H165Z" fill="#174c42" />
          <path d="M159 87Q159 76 170 76H338L390 130V378H159Z" fill="#fffdf3" />
          <path d="M338 76V119Q338 130 350 130H390Z" fill="#ebd7a5" />
          <g strokeWidth="3.2">
            <path d="M192 133h92m-92 11h64" />
            <path
              stroke="#98ab99"
              d="M192 171h164m-164 12h115m-115 38h164m-164 12h164m-164 12h83m-83 38h155m-155 12h132"
            />
          </g>
          <path stroke="#ffc55f" strokeWidth="14" d="M196 206h143" />
          <path d="M192 206h150" />
          <path
            d="M194 347q38-51 34-23t-20 17q-4-13 45-12t-8 14q-25 3 15-8l-6 9 21-8m-73 17h74"
            strokeWidth="1.6"
          />
          <circle cx="337" cy="319" r="22" fill="#f0bb59" />
          <circle cx="337" cy="319" r="17" strokeDasharray="2 3" />
          <path d="m330 318 5 6 10-11" strokeWidth="3.5" />
        </g>
        <g transform="rotate(7 387 176)">
          <path d="M438 221l62 66" strokeWidth="22" />
          <path d="M440 220l60 66" strokeWidth="17" stroke="#ffbd5b" />
          <path d="M440 219l12 14" strokeWidth="19" />
          <circle cx="391" cy="167" r="76" fill="#145949" />
          <circle cx="394" cy="164" r="75" fill="#f5bd63" />
          <circle cx="394" cy="164" r="62" fill="#fffdf3" />
          <g strokeWidth="3">
            <path d="M395 126v65m-28 6h55m-45-6h36M358 140q17 3 37-4q20 7 36 4" />
            <circle cx="395" cy="136" r="5" fill="#ffcb73" />
          </g>
          <path d="m365 141-14 27h28l-14-27m59 0-14 27h28l-14-27" />
          <path fill="#34826c" d="M350 168q15 22 30 0zM409 168q15 22 30 0z" />
        </g>
        <g transform="translate(55 84) rotate(-6)">
          <path
            d="M38 7h74a39 39 0 0 1 0 78h-4l14 27-44-27H38a39 39 0 0 1 0-78"
            fill="#184c42"
          />
          <path
            d="M38 0h74a39 39 0 0 1 0 78h-4l14 27-44-27H38a39 39 0 0 1 0-78"
            fill="#227761"
          />
          {[6, 18, 32, 16, 42, 24, 14, 31, 18, 6].map((n, i) => (
            <path
              key={i}
              d={'M' + (30 + 10 * i) + ' ' + (39 - n / 2) + 'v' + n}
              stroke={i === 4 ? '#ffd081' : '#fffbed'}
              strokeWidth="5"
            />
          ))}
        </g>
        <path
          d="M86 206v26m-12-13h24M461 62v23m-11-11h22M227 25v24m-12-12h24"
          strokeWidth="2.4"
        />
        <path
          d="M43 162q17 0 17-20 0 20 17 20-17 0-17 20 0-20-17-20ZM396 52q14 0 14-16 0 16 14 16-14 0-14 16 0-16-14-16Z"
          fill="#f7bb57"
        />
      </g>
    </svg>
  )
}
