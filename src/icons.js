const lines = {
  minus: 'M5 12h14', plus:'M5 12h14M12 5v14', close:'m5 5 14 14M5 19 19 5',
  eye:'M2 12Q12 -3 22 12 12 27 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  reset:'M4 9a8.5 8.5 0 1 1 .7 8M4 4v5h5',
  help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 5 2.4Q12 13 12 14M12 17v.1',
  edit:'M4 7h5m4 0h7M4 17h8m4 0h4M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  phone:'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M11 18.5h2',
  mask:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zm12 1 6 6m0-6-6 6',
  heart:'M12 21 3 12C-2 5 6 0 12 7 18 0 26 5 21 12Z',
  film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4',
  text:'M4 7V4h16v3M12 4v16M8 20h8',
  snow:'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3.4 7l17.2 10M3.4 10.4l4-1-1-4M20.6 13.5l-4 1 1 4M3.4 17 20.6 7M3.4 13.5l4 1-1 4M20.6 10.4l-4-1 1-4',
  count:'M10 2h4M12 2v3m5 2 2-2M20 13.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 13.5l3-4',
  draw:'M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5M4 15l5 5',
  check:'m5 12 5 5 9-10', qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 14v3h3v4m3 0v-1m0-6v1M14 21h-.5',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  tap:'M8 14V6a2 2 0 0 1 4 0v6m0-2q1-1 2-1l6 3v4q0 2-2 5H9L3 14q1-3 5 0',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v1',
  arrow:'M5 19 19 5M6 5h13v13', copy:'M9 9h12v12H9zM15 6V3H3v12h3',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
  pause:'M6 5h3v14H6zm9 0h3v14h-3z', play:'M6 4v16l13-8Z',
};
export function icon(key) {
  const solid = ['play','pause','heart'].includes(key);
  return `<svg class="i-${key}" viewBox="0 0 24 24" width="20" height="20" fill="${solid?'currentColor':'none'}" stroke="currentColor" stroke-width="${solid?1.4:1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${lines[key]}"/></svg>`;
}
