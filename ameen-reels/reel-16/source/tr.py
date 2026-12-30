import sys,soundfile as sf
from faster_whisper import WhisperModel
m=WhisperModel('small.en',device='cpu',compute_type='int8')
for f in sys.argv[1:]:
    s,_=m.transcribe(sf.read(f,dtype='float32')[0],word_timestamps=True,beam_size=5); print(f,' | '.join(' '.join(f'{w.word.strip()}[{w.start:.2f}-{w.end:.2f}]' for w in x.words) for x in s))
