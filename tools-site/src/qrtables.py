
import qrcode.base as b, qrcode.util as u, json
rs=[[list(b.RS_BLOCK_TABLE[(v-1)*4+l]) for l in range(4)] for v in range(1,41)]
al=[list(x) for x in u.PATTERN_POSITION_TABLE]
print(json.dumps({'rs':rs,'al':al},separators=(',',':')))
