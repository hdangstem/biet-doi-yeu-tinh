/* Tự sinh từ levels/*.json bởi tools/build-levels.js — đừng sửa tay */
window.LEVELS = [
 {
  "id": "1-1",
  "name": "Xe rời xưởng",
  "region": 1,
  "grid": {
   "cols": 4,
   "rows": 3
  },
  "start": {
   "col": 0,
   "row": 1,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 1
   },
   {
    "type": "tree",
    "col": 3,
    "row": 0
   },
   {
    "type": "tree",
    "col": 0,
    "row": 2
   }
  ],
  "goals": {
   "deliver": [],
   "endAt": [
    2,
    1
   ]
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right"
  ],
  "maxElves": 3,
  "starTarget": 2,
  "stars": {
   "collect": []
  },
  "narration": "Xe trượt sắp rời xưởng! Các yêu tinh ơi, dẫn xe tới lá cờ nhé!",
  "sample": [
   "right",
   "right"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "1-2",
  "name": "Đến cổng làng",
  "region": 1,
  "grid": {
   "cols": 4,
   "rows": 3
  },
  "start": {
   "col": 0,
   "row": 1,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 1
   },
   {
    "type": "tree",
    "col": 1,
    "row": 0
   },
   {
    "type": "tree",
    "col": 2,
    "row": 2
   }
  ],
  "goals": {
   "deliver": [],
   "endAt": [
    3,
    1
   ]
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right"
  ],
  "maxElves": 4,
  "starTarget": 3,
  "stars": {
   "collect": []
  },
  "narration": "Cổng làng ở xa hơn một chút. Mình cần mấy bước nhỉ?",
  "sample": [
   "right",
   "right",
   "right"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "1-3",
  "name": "Trượt dốc tuyết",
  "region": 1,
  "grid": {
   "cols": 4,
   "rows": 3
  },
  "start": {
   "col": 1,
   "row": 0,
   "facing": "down"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 1,
    "row": 0
   },
   {
    "type": "tree",
    "col": 0,
    "row": 2
   },
   {
    "type": "tree",
    "col": 3,
    "row": 0
   },
   {
    "type": "snowpile",
    "col": 3,
    "row": 2
   }
  ],
  "goals": {
   "deliver": [],
   "endAt": [
    1,
    2
   ]
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right"
  ],
  "maxElves": 3,
  "starTarget": 2,
  "stars": {
   "collect": []
  },
  "narration": "Lá cờ ở dưới dốc tuyết. Xe phải đi xuống!",
  "sample": [
   "down",
   "down"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "1-4",
  "name": "Góc vườn thông",
  "region": 1,
  "grid": {
   "cols": 5,
   "rows": 4
  },
  "start": {
   "col": 0,
   "row": 0,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 0
   },
   {
    "type": "tree",
    "col": 0,
    "row": 2
   },
   {
    "type": "tree",
    "col": 1,
    "row": 2
   },
   {
    "type": "tree",
    "col": 4,
    "row": 3
   },
   {
    "type": "tree",
    "col": 3,
    "row": 1
   }
  ],
  "goals": {
   "deliver": [],
   "endAt": [
    2,
    1
   ]
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right"
  ],
  "maxElves": 4,
  "starTarget": 3,
  "stars": {
   "collect": []
  },
  "narration": "Lá cờ nằm ở góc vườn thông. Xe phải đổi hướng một lần!",
  "sample": [
   "right",
   "right",
   "down"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "1-5",
  "name": "Đường chữ L",
  "region": 1,
  "grid": {
   "cols": 5,
   "rows": 4
  },
  "start": {
   "col": 0,
   "row": 3,
   "facing": "up"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 3
   },
   {
    "type": "tree",
    "col": 1,
    "row": 3
   },
   {
    "type": "tree",
    "col": 1,
    "row": 2
   },
   {
    "type": "tree",
    "col": 2,
    "row": 2
   },
   {
    "type": "tree",
    "col": 4,
    "row": 0
   }
  ],
  "goals": {
   "deliver": [],
   "endAt": [
    2,
    1
   ]
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right"
  ],
  "maxElves": 5,
  "starTarget": 4,
  "stars": {
   "collect": []
  },
  "narration": "Đường đi hình chữ L. Đi hướng nào trước đây?",
  "sample": [
   "up",
   "up",
   "right",
   "right"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "2-1",
  "name": "Món quà đầu tiên",
  "region": 2,
  "grid": {
   "cols": 4,
   "rows": 3
  },
  "start": {
   "col": 0,
   "row": 1,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 1
   },
   {
    "type": "house",
    "col": 2,
    "row": 1,
    "resident": "arctic-fox"
   },
   {
    "type": "tree",
    "col": 1,
    "row": 0
   },
   {
    "type": "tree",
    "col": 3,
    "row": 2
   }
  ],
  "goals": {
   "deliver": [
    [
     2,
     1
    ]
   ],
   "endAt": null
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right",
   "chimney"
  ],
  "maxElves": 4,
  "starTarget": 3,
  "stars": {
   "collect": []
  },
  "narration": "Bạn cáo tuyết đang chờ quà. Tới nhà bạn ấy rồi thả quà vào ống khói nhé!",
  "sample": [
   "right",
   "right",
   "chimney"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "2-2",
  "name": "Nhà gấu trắng",
  "region": 2,
  "grid": {
   "cols": 5,
   "rows": 4
  },
  "start": {
   "col": 0,
   "row": 0,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 0
   },
   {
    "type": "house",
    "col": 1,
    "row": 2,
    "resident": "polar-bear"
   },
   {
    "type": "tree",
    "col": 2,
    "row": 1
   },
   {
    "type": "tree",
    "col": 0,
    "row": 2
   }
  ],
  "goals": {
   "deliver": [
    [
     1,
     2
    ]
   ],
   "endAt": null
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right",
   "chimney"
  ],
  "maxElves": 5,
  "starTarget": 4,
  "stars": {
   "collect": []
  },
  "narration": "Gấu trắng đang chờ quà. Các yêu tinh ơi, dẫn xe trượt đến nhà bạn ấy nhé!",
  "sample": [
   "right",
   "down",
   "down",
   "chimney"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "2-3",
  "name": "Kẹo gậy dọc đường",
  "region": 2,
  "grid": {
   "cols": 5,
   "rows": 4
  },
  "start": {
   "col": 0,
   "row": 2,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 2
   },
   {
    "type": "house",
    "col": 3,
    "row": 1,
    "resident": "arctic-fox"
   },
   {
    "type": "candy",
    "col": 1,
    "row": 1
   },
   {
    "type": "tree",
    "col": 1,
    "row": 3
   },
   {
    "type": "tree",
    "col": 2,
    "row": 3
   },
   {
    "type": "tree",
    "col": 4,
    "row": 2
   }
  ],
  "goals": {
   "deliver": [
    [
     3,
     1
    ]
   ],
   "endAt": null
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right",
   "chimney"
  ],
  "maxElves": 6,
  "starTarget": 5,
  "stars": {
   "collect": []
  },
  "narration": "Có kẹo gậy trên đường! Nhặt kẹo rồi mang quà tới nhà cáo tuyết nhé.",
  "sample": [
   "up",
   "right",
   "right",
   "right",
   "chimney"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "2-4",
  "name": "Hai ống khói",
  "region": 2,
  "grid": {
   "cols": 6,
   "rows": 4
  },
  "start": {
   "col": 0,
   "row": 0,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 0
   },
   {
    "type": "house",
    "col": 2,
    "row": 0,
    "resident": "polar-bear"
   },
   {
    "type": "house",
    "col": 2,
    "row": 2,
    "resident": "arctic-fox"
   },
   {
    "type": "tree",
    "col": 3,
    "row": 1
   },
   {
    "type": "tree",
    "col": 1,
    "row": 2
   },
   {
    "type": "tree",
    "col": 5,
    "row": 0
   },
   {
    "type": "tree",
    "col": 4,
    "row": 3
   }
  ],
  "goals": {
   "deliver": [
    [
     2,
     0
    ],
    [
     2,
     2
    ]
   ],
   "endAt": null
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right",
   "chimney"
  ],
  "maxElves": 7,
  "starTarget": 6,
  "stars": {
   "collect": []
  },
  "narration": "Hôm nay có hai nhà chờ quà. Nhớ thả quà ở cả hai ống khói nhé!",
  "sample": [
   "right",
   "right",
   "chimney",
   "down",
   "down",
   "chimney"
  ],
  "hidden": false,
  "builtIn": true
 },
 {
  "id": "2-5",
  "name": "Đường nào ngắn hơn",
  "region": 2,
  "grid": {
   "cols": 6,
   "rows": 4
  },
  "start": {
   "col": 0,
   "row": 0,
   "facing": "right"
  },
  "tiles": [
   {
    "type": "workshop",
    "col": 0,
    "row": 0
   },
   {
    "type": "house",
    "col": 2,
    "row": 2,
    "resident": "polar-bear"
   },
   {
    "type": "tree",
    "col": 1,
    "row": 1
   },
   {
    "type": "tree",
    "col": 1,
    "row": 2
   },
   {
    "type": "tree",
    "col": 3,
    "row": 1
   },
   {
    "type": "tree",
    "col": 4,
    "row": 3
   },
   {
    "type": "snowman",
    "col": 4,
    "row": 1
   }
  ],
  "goals": {
   "deliver": [
    [
     2,
     2
    ]
   ],
   "endAt": null
  },
  "allowedCards": [
   "up",
   "down",
   "left",
   "right",
   "chimney"
  ],
  "maxElves": 7,
  "starTarget": 5,
  "stars": {
   "collect": []
  },
  "narration": "Có hai đường tới nhà gấu trắng. Đường nào ngắn hơn nhỉ?",
  "sample": [
   "right",
   "right",
   "down",
   "down",
   "chimney"
  ],
  "hidden": false,
  "builtIn": true
 }
];
