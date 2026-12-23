#!/usr/bin/env python3
"""Draw two alternate footfalls on the ranch's original SVG actors.

Only the boot/paw/leg paths change, so all original outlines, colors,
faces, equipment, paper-shadows and canvas extents are retained.
"""
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'assets'/'sprites'
chick_leg=('M26 47v7l-5 2m5-2 5 2m8-9v7l-4 2m4-2 5 2',
 'M26 47l-4 6-5 1m5-1 4 4m11-10 5 4 5 0m-5 0 2 4',
 'M26 47l4 5 5 1m-5-1-2 4m9-9-4 7-5 2m5-2 4 2')
frames={
 'chick':[chick_leg],
 'chick-awakened':[chick_leg],
 'guardian':[
  ('M23 47l-3 9 9 1 3-7 3 7 9-1-3-9',
   'M23 47l-7 6 2 4 10-1 4-6 4 5 8-3-3-5',
   'M23 47l-2 5 8 3 3-5 4 6 10 1 2-4-7-6')],
 'fox-normal':[
  ('M14 31q0-12 18-14l14 9 1 16-7 1-3-7H25l-4 7-8-1 3-9Z',
   'M14 31q0-12 18-14l14 9 6 13-7 2-8-5H25l-9 5-7-3 7-5Z',
   'M14 31q0-12 18-14l14 9-4 15-8 1 4-6H25l3 3-8 4-5-3 1-7Z'),
  ('M14 38l-1 4 8 1 3-5m14 0 2 5h7v-5',
   'M14 36l-5 2 7 3 7-4m17-1 5 5 7-2-3-5',
   'M16 36l-1 4 5 3 8-4m9-1-3 4 8-1 2-5')],
 'fox-swift':[
  ('M20 26Q26 13 46 22l8 9 9 3-4 6-19-6-13 1-9 8-8-4Z',
   'M20 26Q26 13 46 22l8 9 10 1-2 7-22-5-13 1-13 5-7-4Z',
   'M20 26Q26 13 46 22l8 9-1 12-7-1-6-8-13 1 1 5-8 2-4-8Z'),
  ('M14 36l-4 3 8 4 4-4m34-6 7 1-4 6-6-2',
   'M12 33l-5 3 7 4 7-3m34-6 9 1-2 7-7-3',
   'M16 35l4 7 8-2-1-4m18 1 1 5 7 1 1-6')],
 'fox-brute':[
  ('M13 34Q16 8 37 13l14 8 3 29H43l-3-8H28l-3 8H13Z',
   'M13 34Q16 8 37 13l14 8 8 27H48l-8-6H28l-8 8H9Z',
   'M13 34Q16 8 37 13l14 8-1 29H39l1-8H28l3 6-11 2-5-6Z'),
  ('M13 43v7h12l2-7m14 0 2 7h11v-8',
   'M13 43l-4 7h11l6-7m17 0 5 5h11l-3-7',
   'M17 43l3 7 11-2-3-5m13 0-2 7h11v-8')]
}
for stem, paths in frames.items():
 original=(root/(stem+'.svg')).read_text()
 for frame in ('a','b'):
  content=original
  for source,a,b in paths:
   assert content.count(source)==1,(stem,source)
   content=content.replace(source,a if frame=='a' else b)
  (root/(stem+'-stride-'+frame+'.svg')).write_text(content)
