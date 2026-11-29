"""Fetch official SCT DATEX II and publish geolocated incidents within 15 km."""
import datetime as dt
import json
import math
import pathlib
import urllib.request
import xml.etree.ElementTree as ET

SOURCE = "https://infocar.dgt.es/datex2/sct/SituationPublication/all/content.xml"
CENTER = (41.69, 2.16)
RADIUS = 15
XSI = "{http://www.w3.org/2001/XMLSchema-instance}type"

def nodes(el, name):
    return [x for x in el.iter() if x.tag.rsplit("}", 1)[-1] == name]

def value(el, name):
    return next(((x.text or "").strip() for x in nodes(el, name)), "")

def date(s):
    try:
        d = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
        return d if d.tzinfo else None
    except ValueError:
        return None

def distance(lat, lon):
    a, b = map(math.radians, CENTER)
    c, d = map(math.radians, (lat, lon))
    h = math.sin((c-a)/2)**2 + math.cos(a)*math.cos(c)*math.sin((d-b)/2)**2
    return 6371*2*math.asin(math.sqrt(min(1,h)))

def parse(raw):
    root = ET.fromstring(raw)
    if not nodes(root, "payloadPublication") and not nodes(root, "situation"):
        raise ValueError("Unrecognized DATEX publication")
    now = dt.datetime.now(dt.timezone.utc)
    publication = value(root, "publicationTime")
    published = date(publication)
    if not published or not -300 <= (now-published).total_seconds() <= 1800:
        raise ValueError("Publication timestamp missing or stale")
    events, omitted = [], 0
    for record in nodes(root, "situationRecord"):
        if value(record, "validityStatus") == "suspended":
            continue
        start = date(value(record,"overallStartTime"))
        end = date(value(record,"overallEndTime"))
        if (start and start > now) or (end and end < now):
            continue
        distances = []
        for p in record.iter():
            children = {x.tag.rsplit("}",1)[-1]: x.text for x in p}
            try:
                lat, lon = float(children["latitude"]), float(children["longitude"])
                if 40 <= lat <= 43 and -1 <= lon <= 4:
                    distances.append(distance(lat,lon))
            except (ValueError, TypeError, KeyError):
                pass
        if not distances:
            omitted += 1
            continue
        d = min(distances)
        if d > RADIUS:
            continue
        typ = record.attrib.get(XSI,"").lower()
        label = ("Accident" if "accident" in typ else "Obres" if "roadworks" in typ or "maintenance" in typ else "Retencions" if "abnormaltraffic" in typ else "Afectació viària")
        comments = [v.text.strip() for c in nodes(record,"generalPublicComment") for v in nodes(c,"value") if v.text and v.text.strip()]
        urgent = "accident" in typ or any(x in " ".join(record.itertext()).lower() for x in ("closed","closure"))
        events.append(dict(label=label,road=value(record,"roadNumber") or value(record,"roadName"),description=" · ".join(dict.fromkeys(comments)),distance=round(d,3),time=value(record,"situationRecordVersionTime") or value(record,"situationRecordCreationTime"),urgent=urgent))
    return dict(events=events,omitted=omitted,publicationTime=publication)

if __name__ == "__main__":
    request = urllib.request.Request(SOURCE, headers={"User-Agent":"OnaCodinenca-Transit/0.2","Accept":"application/xml"})
    import time
    import urllib.error
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                print("SCT HTTP", response.status, "Content-Type:", response.headers.get("Content-Type"), flush=True)
                raw = response.read(20_000_001)
            break
        except (urllib.error.URLError, TimeoutError) as exc:
            print(f"SCT download attempt {attempt+1}/3: {exc}", flush=True)
            if attempt == 2:
                raise
            time.sleep(5 * (attempt+1))
    if len(raw)>20_000_000:
        raise ValueError("Feed too large")
    data = parse(raw)
    target = pathlib.Path("data/incidents.json")
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
