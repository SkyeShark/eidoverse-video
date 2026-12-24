"""_tealayout.py: where the tea things stand (table.py, steam.py, anything that follows them). From every camera of the film the flame stands free between the two cups, with the dark behind it; the pot stands behind the rose cup, its handle towards the jade one.
Heights are above the table top ZTOP"""
ROSE_AT, JADE_AT, POT_AT, CANDLE_AT = (tx - .125, ty - .060), (tx + .122, ty - .020), (tx - .190, ty + .190), (tx + .020, ty + .100)
POT_TURN, CUP_Z, TEA_Z, CANDLE_H, WATTS = math.radians(205), .0039, dict(rose=.0520, jade=.0490), .064, 6.5
FLAME = (CANDLE_AT[0], CANDLE_AT[1], ZTOP + .006 + CANDLE_H + .020)      # the middle of the flame
# True: exactly what the film shows. False: two touches made after it was shot: the upstairs brackets 26 cm lower (no flame close under a carved brace), and a few drops of fallen wax on the table. The same for film, game and vr
AS_FILMED = True
