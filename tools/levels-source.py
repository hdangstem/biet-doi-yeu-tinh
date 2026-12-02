# Nguồn tạo 10 file JSON màn chơi (chạy một lần; sau đó giáo viên có thể sửa trực tiếp file JSON).
import json, os
ARROWS = ["up", "down", "left", "right"]
ALL2 = ARROWS + ["chimney"]
def T(t, c, r, **kw):
    d = {"type": t, "col": c, "row": r}; d.update(kw); return d
L = []
def lv(id, name, region, cols, rows, start, tiles, deliver, endAt, allowed, maxElves, starTarget, narration, collect=None, sample=None):
    L.append({"id": id, "name": name, "region": region,
      "grid": {"cols": cols, "rows": rows},
      "start": {"col": start[0], "row": start[1], "facing": start[2]},
      "tiles": [T("workshop", start[0], start[1])] + tiles,
      "goals": {"deliver": deliver, "endAt": endAt},
      "allowedCards": allowed, "maxElves": maxElves, "starTarget": starTarget,
      "stars": {"collect": collect or []},
      "narration": narration, "sample": sample or [], "hidden": False, "builtIn": True})

lv("1-1","Xe rời xưởng",1,4,3,(0,1,"right"),[T("tree",3,0),T("tree",0,2)],[], [2,1],ARROWS,3,2,
   "Xe trượt sắp rời xưởng! Các yêu tinh ơi, dẫn xe tới lá cờ nhé!", sample=["right","right"])
lv("1-2","Đến cổng làng",1,4,3,(0,1,"right"),[T("tree",1,0),T("tree",2,2)],[], [3,1],ARROWS,4,3,
   "Cổng làng ở xa hơn một chút. Mình cần mấy bước nhỉ?", sample=["right","right","right"])
lv("1-3","Trượt dốc tuyết",1,4,3,(1,0,"down"),[T("tree",0,2),T("tree",3,0),T("snowpile",3,2)],[], [1,2],ARROWS,3,2,
   "Lá cờ ở dưới dốc tuyết. Xe phải đi xuống!", sample=["down","down"])
lv("1-4","Góc vườn thông",1,5,4,(0,0,"right"),[T("tree",0,2),T("tree",1,2),T("tree",4,3),T("tree",3,1)],[], [2,1],ARROWS,4,3,
   "Lá cờ nằm ở góc vườn thông. Xe phải đổi hướng một lần!", sample=["right","right","down"])
lv("1-5","Đường chữ L",1,5,4,(0,3,"up"),[T("tree",1,3),T("tree",1,2),T("tree",2,2),T("tree",4,0)],[], [2,1],ARROWS,5,4,
   "Đường đi hình chữ L. Đi hướng nào trước đây?", sample=["up","up","right","right"])

lv("2-1","Món quà đầu tiên",2,4,3,(0,1,"right"),[T("house",2,1,resident="arctic-fox"),T("tree",1,0),T("tree",3,2)],[[2,1]], None,ALL2,4,3,
   "Bạn cáo tuyết đang chờ quà. Tới nhà bạn ấy rồi thả quà vào ống khói nhé!", sample=["right","right","chimney"])
lv("2-2","Nhà gấu trắng",2,5,4,(0,0,"right"),[T("house",1,2,resident="polar-bear"),T("tree",2,1),T("tree",0,2)],[[1,2]], None,ALL2,5,4,
   "Gấu trắng đang chờ quà. Các yêu tinh ơi, dẫn xe trượt đến nhà bạn ấy nhé!", sample=["right","down","down","chimney"])
lv("2-3","Kẹo gậy dọc đường",2,5,4,(0,2,"right"),[T("house",3,1,resident="arctic-fox"),T("candy",1,1),T("tree",1,3),T("tree",2,3),T("tree",4,2)],[[3,1]], None,ALL2,6,5,
   "Có kẹo gậy trên đường! Nhặt kẹo rồi mang quà tới nhà cáo tuyết nhé.", sample=["up","right","right","right","chimney"])
lv("2-4","Hai ống khói",2,6,4,(0,0,"right"),[T("house",2,0,resident="polar-bear"),T("house",2,2,resident="arctic-fox"),T("tree",3,1),T("tree",1,2),T("tree",5,0),T("tree",4,3)],[[2,0],[2,2]], None,ALL2,7,6,
   "Hôm nay có hai nhà chờ quà. Nhớ thả quà ở cả hai ống khói nhé!", sample=["right","right","chimney","down","down","chimney"])
lv("2-5","Đường nào ngắn hơn",2,6,4,(0,0,"right"),[T("house",2,2,resident="polar-bear"),T("tree",1,1),T("tree",1,2),T("tree",3,1),T("tree",4,3),T("snowman",4,1)],[[2,2]], None,ALL2,7,5,
   "Có hai đường tới nhà gấu trắng. Đường nào ngắn hơn nhỉ?", sample=["right","right","down","down","chimney"])

os.makedirs("levels", exist_ok=True)
for l in L:
    with open(f"levels/{l['id']}.json", "w", encoding="utf-8") as f:
        json.dump(l, f, ensure_ascii=False, indent=2)
print(len(L), "levels written")
