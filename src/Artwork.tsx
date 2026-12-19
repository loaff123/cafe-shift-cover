/** Original vector artwork. Separate groups let the pose stay legible with motion off. */
export function Mascot() {
  const ink = '#28241f',
    red = '#ff6039',
    paper = '#fffdf4'
  return (
    <svg
      aria-hidden="true"
      className="mascot"
      viewBox="0 0 185 152"
      fill="none"
      stroke={ink}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="90" cy="141" rx="51" ry="3.5" stroke="none" fill={ink} />
      <g className="sparks">
        <path d="M13 57h16m-20 8h12m-6 31h9m-5 8h12m116-77 7-7m-16 2 2-9m14 24 10-2" strokeWidth="2.5" />
        <path
          d="M29 21q0 9 8 10-8 1-8 10-1-9-8-10 8-1 8-10ZM161 80q1 9 8 10-8 1-8 10-1-9-8-10 8-1 8-10Z"
          fill={paper}
          strokeWidth="2"
        />
      </g>
      <g className="walker">
        <path d="M76 90q-4 28-27 22m39-23q5 21 25 27" strokeWidth="7.5" />
        {/* sneakers */}
        <g transform="rotate(35 45 117)">
          <path fill={paper} d="M33 99h11l9 10-6 7-14-4Z" />
          <path fill={red} d="M32 101q10 3 18 10l-3 11c1 0 13-2 15 7l-2 5H28q-2-24 4-33Z" />
          <path d="M28 130h34l-1 5H28Z" fill={paper} />
          <path d="m46 117 4 2m-6 2 4 2" strokeWidth="2" />
        </g>
        <g transform="rotate(-28 122 118)">
          <path fill={paper} d="M110 109h15v14h-15Z" />
          <path fill={red} d="M108 110q10 4 17 1l2 5q21-11 23 12l-1 5h-41Z" />
          <path d="M108 128h42l-1 6h-41Z" fill={paper} />
          <path d="m128 116 3 4m2-6 3 4" strokeWidth="2" />
        </g>
        {/* arms and gloves */}
        <path d="M59 57Q37 54 35 74m71-12q20 24 32-2" strokeWidth="6.4" />
        <path fill={paper} d="M31 72q5-4 11 1l-1 4c7 6 0 18-12 12q-10-2-3-10l5-3Z" />
        <path d="m31 76 10 1m-9 11 1-4m4 4 1-4" strokeWidth="2" />
        <g className="wave">
          <path
            fill={paper}
            d="M132 61q-6-5-5-10-7-7-3-10 2-2 8 4l4-13c1-5 8-5 7 1l-2 11 8-6q6-4 6 3l-7 8q8-4 8 1 0 5-12 12l-1 4q-5 3-12-2Z"
          />
          <path d="m132 60 12 3m-10-16q6 0 6 6" strokeWidth="2" />
        </g>
        <g transform="rotate(-10 80 53)">
          {/* cup and lid */}
          <path fill={paper} d="M47 31h66l-7 62q-27 6-52-1Z" />
          <path d="m48 36 64-1-.6 5-62 1Z" stroke="none" fill={ink} />
          <path fill={red} d="M46 26l6-12q22-5 56 0l5 12Z" />
          <path d="M57 18q12-2 21-2" stroke={paper} strokeWidth="2.2" />
          <path fill={red} d="M43 25q35-3 73 0l1 10q-35-1-75 0Z" />
          <path d="M56 86q23 5 49 1" strokeWidth="2" />
          <g fill={ink} stroke="none">
            <ellipse cx="78" cy="54" rx="3.4" ry="7" />
            <ellipse cx="97" cy="54" rx="3.4" ry="7" />
            <ellipse cx="68" cy="63" rx="5.3" ry="3" fill={red} />
            <ellipse cx="103" cy="63" rx="4" ry="2.6" fill={red} />
          </g>
          <path d="M73 65q11 9 24 1-6 19-21 5Z" fill={ink} />
          <path fill={red} stroke="none" d="M80 73q5-4 11-2-4 6-11 2Z" />
        </g>
      </g>
    </svg>
  )
}

export function PeriodIcon({ morning }: { morning: boolean }) {
  return (
    <svg
      viewBox="0 0 42 42"
      className="period-icon"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {morning ? (
        <>
          <circle cx="21" cy="21" r="10.5" fill="#ffc540" />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 36} 21 21)`} d="M21 2v4" />
          ))}
        </>
      ) : (
        <>
          <path d="M23 4C1 1-3 34 18 37c9 2 18-4 19-14C25 30 15 13 23 4Z" fill="#bbb0f5" />
          <path d="M32 5q0 6 6 7-6 1-6 7-1-6-6-7 5-1 6-7Z" fill="#ffd262" strokeWidth="1.6" />
        </>
      )}
    </svg>
  )
}
