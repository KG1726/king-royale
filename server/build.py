e=open('/home/claude/app/js/engine.js',encoding='utf8').read();f=open('/home/claude/online/flow.src.js',encoding='utf8').read()
open('/home/claude/online/flow.js','w',encoding='utf8').write('/* generato da flow.src.js e js/engine.js: non modificare a mano */\n'+e+'\n'+f+'\nexport const _engine={legalMoves,dominoPlayable,totalHands,NEGS,SUITS,choiceState};\n')
