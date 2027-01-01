const THREE = globalThis.THREE;

const TABLE = {
    F: [
        { joint: 'thumb_03', kind: 3, o: [724.42, 1206.79, 98.52], s: [-0.8305, -0.524, -0.189], a: [0.4361, -0.8227, 0.3648], n: [-0.3467, 0.2205, 0.9117], half: 5.80, root: -6.90, end: 5.70, tip: 7.13, c: [0.568, 0.151, -0.272, -0.209, 0.228, -1.42, -0.158, 0.125], bend: [0.00696, -0.0036, 0.10479, -0.00065, -0.00119, 0.00464, -0.20347, 0.04084, -0.00233, 0.00816, -0.00211, -0.001],
          left: [6944, 6945, 6946, 6947, 6948, 6950, 6951, 6952, 6953, 6954, 6955, 6956, 6958, 6959, 6960, 6962, 6964, 6965, 6966, 6967, 6968, 6970, 6971, 6980, 7019, 7023, 7026, 7028, 7029, 7041, 7046, 7047, 7049, 7051, 7053, 7056, 7058, 7060, 7062, 7064, 7066, 7068, 7069], right: [1585, 1586, 1587, 1588, 1590, 1591, 1592, 1593, 1594, 1595, 1596, 1598, 1599, 1600, 1601, 1603, 1605, 1606, 1607, 1608, 1610, 1611, 1612, 1621, 1660, 1664, 1667, 1669, 1670, 1682, 1687, 1689, 1691, 1693, 1696, 1698, 1700, 1702, 1704, 1706, 1708, 1709, 1710] },
        { joint: 'index_03', kind: 2, o: [820.21, 1268.49, 66.57], s: [-0.2078, -0.1894, 0.9596], a: [0.975, -0.1191, 0.1877], n: [0.0787, 0.9747, 0.2094], half: 4.65, root: -6.50, end: 5.60, tip: 7.19, c: [0.44, 0.058, -0.006, 0.026, -0.058, -2.626, -0.01, 1.39], bend: [-0.01254, 0.00236, 0.06992, 0.00024, 0.00064, 0.00869, -0.30448, -0.02679, 0.00469, 0.0015, 0.00066, 0.00041],
          left: [6095, 6096, 6097, 6098, 6099, 6101, 6102, 6104, 6105, 6106, 6107, 6109, 6110, 6111, 6116, 6122, 6123, 6125, 6127, 6212, 6216, 6224, 6225, 6244, 6253, 6254, 6256, 6258, 6260, 6263, 6265, 6267, 6269, 6271, 6273, 6275, 6276, 7089, 7090, 7091, 7092, 7093, 7094, 7115, 7117, 7119, 7249, 7250, 7255, 7266, 7273, 7274, 7279, 7281, 7283], right: [736, 737, 738, 739, 741, 742, 743, 745, 746, 747, 749, 750, 751, 752, 757, 763, 764, 767, 768, 853, 857, 865, 866, 885, 894, 896, 898, 900, 903, 905, 907, 909, 911, 913, 915, 916, 917, 1730, 1731, 1732, 1733, 1734, 1735, 1757, 1759, 1760, 1890, 1891, 1896, 1907, 1914, 1915, 1921, 1923, 1924] },
        { joint: 'middle_03', kind: 2, o: [831.97, 1279.18, 17.83], s: [0.1074, -0.0911, 0.99], a: [0.9932, 0.0542, -0.1027], n: [-0.0443, 0.9944, 0.0963], half: 4.70, root: -6.10, end: 5.80, tip: 7.38, c: [0.231, 0.017, -0.044, 0.041, 0.285, -1.167, -0.33, -0.775], bend: [0.00091, 0.00329, 0.04366, 0.00036, -0.00001, 0.00676, -0.18147, -0.02449, 0.00202, 0.00028, -0.00035, 0.00024],
          left: [6318, 6319, 6320, 6321, 6322, 6324, 6325, 6326, 6327, 6328, 6329, 6330, 6332, 6333, 6334, 6339, 6344, 6345, 6346, 6347, 6348, 6350, 6435, 6437, 6439, 6442, 6447, 6448, 6467, 6476, 6477, 6479, 6481, 6483, 6486, 6488, 6490, 6492, 6494, 6496, 6498, 6499, 7130, 7131, 7132, 7133, 7134, 7135, 7156, 7158, 7160, 7290, 7291, 7296, 7307, 7314, 7315, 7320, 7322, 7324], right: [959, 960, 961, 962, 964, 965, 966, 967, 968, 969, 970, 972, 973, 974, 975, 980, 985, 986, 987, 988, 990, 991, 1076, 1079, 1080, 1083, 1088, 1089, 1108, 1117, 1119, 1121, 1123, 1126, 1128, 1130, 1132, 1134, 1136, 1138, 1139, 1140, 1771, 1772, 1773, 1774, 1775, 1776, 1798, 1800, 1801, 1931, 1932, 1937, 1948, 1955, 1956, 1962, 1964, 1965] },
        { joint: 'ring_03', kind: 1, o: [821.66, 1280.61, 0.95], s: [0.0973, -0.0786, 0.9921], a: [0.9942, 0.0538, -0.0933], n: [-0.046, 0.9955, 0.0833], half: 4.50, root: -6.20, end: 5.30, tip: 6.82, c: [0.505, -0.024, -0.648, -0.08, -0.333, -1.432, -0.441, -0.675], bend: [0.04597, 0.0117, 0.06036, 0.00081, -0.0009, 0.00752, -0.37646, -0.05922, 0.01669, -0.00149, 0.00138, 0.00171],
          left: [6537, 6538, 6539, 6540, 6541, 6542, 6543, 6544, 6545, 6546, 6547, 6548, 6549, 6550, 6551, 6556, 6562, 6563, 6564, 6565, 6566, 6642, 6644, 6645, 6648, 6653, 6654, 6673, 6682, 6683, 6685, 6687, 6689, 6691, 6693, 6695, 6697, 6699, 6701, 6703, 6704, 7171, 7172, 7173, 7174, 7175, 7176, 7197, 7199, 7201, 7331, 7333, 7341, 7353, 7365, 7377, 7379, 7382], right: [1178, 1179, 1180, 1181, 1182, 1183, 1184, 1185, 1186, 1187, 1188, 1189, 1190, 1191, 1192, 1197, 1203, 1204, 1205, 1206, 1207, 1283, 1285, 1286, 1289, 1294, 1295, 1314, 1323, 1325, 1327, 1329, 1331, 1333, 1335, 1337, 1339, 1341, 1343, 1344, 1345, 1812, 1813, 1814, 1815, 1816, 1817, 1839, 1841, 1842, 1973, 1974, 1982, 1994, 2007, 2019, 2022, 2023] },
        { joint: 'pinky_03', kind: 1, o: [786.04, 1271.64, -32.71], s: [0.3515, -0.0736, 0.9333], a: [0.9353, -0.0172, -0.3536], n: [0.0421, 0.9971, 0.0627], half: 3.70, root: -4.60, end: 3.80, tip: 5.34, c: [0.135, -0.004, 0.825, 0.177, -0.079, -1.694, 0.597, -1.229], bend: [0.01017, 0.02266, 0.09835, 0.00206, 0.00094, 0.01384, -0.32531, -0.02011, 0.02116, 0.00466, 0.00056, 0.0018],
          left: [6744, 6745, 6746, 6748, 6749, 6750, 6751, 6752, 6753, 6754, 6755, 6757, 6758, 6759, 6760, 6765, 6770, 6771, 6772, 6773, 6774, 6775, 6777, 6861, 6863, 6864, 6865, 6868, 6873, 6874, 6875, 6893, 6902, 6903, 6905, 6907, 6910, 6912, 6914, 6916, 6918, 6920, 6922, 6924, 6925, 7212, 7213, 7214, 7215, 7216, 7217, 7236, 7237, 7238, 7240, 7242, 7390, 7391, 7396, 7406, 7407, 7414, 7415, 7420, 7422, 7424], right: [1385, 1386, 1388, 1389, 1390, 1391, 1392, 1393, 1394, 1395, 1397, 1398, 1399, 1400, 1401, 1406, 1411, 1412, 1413, 1414, 1415, 1417, 1418, 1503, 1504, 1505, 1506, 1509, 1514, 1515, 1516, 1534, 1543, 1545, 1547, 1550, 1552, 1554, 1556, 1558, 1560, 1562, 1564, 1565, 1566, 1853, 1854, 1855, 1856, 1857, 1858, 1877, 1878, 1880, 1882, 1883, 2031, 2032, 2037, 2047, 2048, 2055, 2056, 2062, 2064, 2065] },
        { joint: 'ball', kind: 4, o: [63.75, 28.71, 211.06], s: [-0.965, -0.098, 0.2431], a: [0.2478, -0.0386, 0.968], n: [-0.0855, 0.9944, 0.0616], half: 7.40, root: -7.80, end: 5.30, tip: 6.92, c: [0.276, 0.267, -0.094, 0.11, 0.246, 0.011, -0.367, -0.574], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9345, 9346, 9347, 9348, 9349, 9350, 9351, 9368, 9369, 9373, 9374, 9383, 9388, 9390, 9392, 9394, 9396, 9398, 9402, 9404, 9405, 9416, 9418, 9423, 9432, 9438, 9444, 9446, 10056, 10071, 10075, 10076, 10077, 10079, 10080], right: [4042, 4043, 4044, 4045, 4046, 4047, 4048, 4065, 4066, 4070, 4071, 4080, 4086, 4088, 4090, 4092, 4094, 4096, 4099, 4101, 4102, 4114, 4116, 4120, 4129, 4136, 4142, 4145, 4753, 4769, 4772, 4773, 4775, 4776, 4777] },
        { joint: 'ball', kind: 0, o: [82.91, 22.23, 213.66], s: [-0.979, 0.1418, -0.1467], a: [-0.1903, -0.3748, 0.9074], n: [0.0737, 0.9162, 0.3939], half: 4.20, root: -4.40, end: 2.90, tip: 4.43, c: [0.201, 0.67, -0.084, 0.019, -0.252, 0.311, -0.111, -0.193], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9449, 9453, 9454, 9455, 9457, 9458, 9469, 9470, 9474, 9476, 9477, 9479, 9482, 9484, 9486, 9488, 9497, 9498, 9499, 9500, 9505, 9507, 9512, 9517, 9519, 9521, 10439, 10469, 10470, 10471, 10473, 10492, 10493, 10494, 10496], right: [4146, 4150, 4151, 4153, 4154, 4155, 4166, 4167, 4171, 4173, 4175, 4178, 4180, 4182, 4184, 4186, 4194, 4195, 4196, 4197, 4203, 4205, 4209, 4214, 4217, 4219, 5139, 5169, 5170, 5172, 5173, 5192, 5193, 5195, 5196] },
        { joint: 'ball', kind: 0, o: [99.35, 20.59, 204.76], s: [-0.9371, 0.2192, -0.2715], a: [-0.3207, -0.2342, 0.9178], n: [0.1376, 0.9472, 0.2897], half: 3.50, root: -3.40, end: 3.40, tip: 5.10, c: [0.193, 0.616, -0.487, -0.045, 0.068, 0.394, -0.579, -3.21], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9666, 9667, 9668, 9669, 9670, 9671, 9672, 9673, 9678, 9680, 9681, 9682, 9683, 9687, 9689, 9690, 9692, 9694, 9696, 9698, 9700, 9708, 9709, 9710, 9711, 9714, 9715, 9716, 9718, 9722, 9724, 9728, 9730, 9734, 9736, 10444, 10479, 10511, 10512, 10514, 10526, 10527, 10528, 10530], right: [4363, 4364, 4365, 4366, 4367, 4368, 4369, 4370, 4375, 4377, 4378, 4379, 4380, 4384, 4386, 4388, 4390, 4392, 4394, 4396, 4398, 4405, 4406, 4407, 4408, 4411, 4412, 4414, 4416, 4420, 4421, 4425, 4428, 4432, 4435, 5144, 5179, 5211, 5213, 5214, 5226, 5227, 5229, 5230] },
        { joint: 'ball', kind: 0, o: [114.15, 21.61, 192.03], s: [-0.8895, 0.156, -0.4294], a: [-0.4565, -0.2669, 0.8488], n: [0.0178, 0.951, 0.3086], half: 3.20, root: -3.00, end: 2.90, tip: 4.30, c: [-0.09, 0.268, 1.22, 0.052, 0.468, 0.535, -0.251, -0.339], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9675, 9680, 9709, 9711, 9713, 9714, 9720, 9795, 9839, 9840, 9841, 9843, 9844, 9845, 9847, 9848, 9854, 9855, 9858, 9859, 9860, 9864, 9866, 9867, 9869, 9872, 9874, 9876, 9878, 9887, 9888, 9889, 9890, 9893, 9895, 9897, 9901, 9902, 9905, 9907, 9909, 9911, 10434, 10449, 10459, 10460, 10464, 10485, 10487, 10488, 10502, 10504, 10505], right: [4372, 4377, 4406, 4408, 4410, 4411, 4417, 4492, 4536, 4537, 4539, 4540, 4541, 4543, 4544, 4545, 4551, 4552, 4555, 4556, 4557, 4561, 4563, 4565, 4568, 4570, 4572, 4574, 4576, 4584, 4585, 4586, 4587, 4590, 4593, 4595, 4598, 4599, 4602, 4604, 4607, 4609, 5134, 5149, 5159, 5160, 5164, 5186, 5187, 5188, 5203, 5204, 5205] },
        { joint: 'ball', kind: 0, o: [126.16, 18.46, 173.22], s: [-0.9878, -0.1517, -0.0359], a: [0.0346, -0.4383, 0.8982], n: [-0.152, 0.8859, 0.4382], half: 2.50, root: -2.60, end: 2.20, tip: 3.73, c: [0.258, 0.277, -0.637, 0.329, 0.373, -3.258, 0, 0], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [10536, 10538, 10539, 10540, 10552, 10556, 10559, 10562, 10564, 10566, 10568, 10570, 10581, 10582, 10587, 10589, 10594, 10599, 10601, 10603, 10665, 10676, 10678, 10680, 10681, 10682, 10684], right: [5237, 5238, 5239, 5240, 5252, 5256, 5261, 5263, 5265, 5267, 5269, 5271, 5281, 5282, 5288, 5290, 5294, 5299, 5302, 5304, 5365, 5376, 5379, 5380, 5381, 5383, 5384] },
    ],
    M: [
        { joint: 'thumb_03', kind: 3, o: [806.48, 1318.25, 103.12], s: [-0.8413, -0.5023, -0.1996], a: [0.413, -0.8356, 0.3622], n: [-0.3487, 0.2224, 0.9105], half: 6.50, root: -7.20, end: 6.30, tip: 7.85, c: [0.757, 0.143, -0.302, -0.211, 0.22, -1.57, -0.128, 0.27], bend: [0.03723, 0.00357, 0.13082, -0.00027, -0.0013, 0.00609, -0.24747, 0.03336, 0.00556, 0.00763, -0.00261, -0.00061],
          left: [6889, 6890, 6891, 6892, 6893, 6896, 6897, 6898, 6899, 6900, 6901, 6903, 6904, 6905, 6907, 6909, 6910, 6912, 6915, 6971, 6973, 6974, 6986, 6991, 6992, 6994, 6996, 6998, 7001, 7003, 7005, 7007, 7009, 7011, 7013, 7014], right: [1574, 1575, 1576, 1577, 1579, 1581, 1582, 1583, 1584, 1585, 1587, 1588, 1589, 1590, 1592, 1594, 1595, 1597, 1600, 1656, 1658, 1659, 1671, 1676, 1678, 1680, 1682, 1685, 1687, 1689, 1691, 1693, 1695, 1697, 1698, 1699] },
        { joint: 'index_03', kind: 2, o: [909.95, 1382.83, 70.15], s: [-0.2588, -0.1779, 0.9494], a: [0.9604, -0.1528, 0.2332], n: [0.1036, 0.9721, 0.2104], half: 5.20, root: -6.90, end: 6.10, tip: 7.70, c: [0.588, 0.049, -0.021, 0.059, -0.103, -2.736, 0.018, 1.233], bend: [-0.02809, 0.00045, 0.14322, 0.00023, 0.00145, 0.01024, -0.36685, -0.03429, 0.0073, 0.00129, 0.00058, 0.00106],
          left: [6040, 6041, 6042, 6043, 6044, 6046, 6047, 6049, 6050, 6051, 6052, 6054, 6055, 6056, 6061, 6169, 6170, 6189, 6198, 6199, 6201, 6203, 6205, 6208, 6210, 6212, 6214, 6216, 6218, 6220, 6221, 7034, 7035, 7036, 7037, 7038, 7039, 7060, 7062, 7064, 7194, 7195, 7200, 7211, 7218, 7219, 7224, 7226, 7228], right: [725, 726, 727, 728, 730, 731, 732, 734, 735, 736, 738, 739, 740, 741, 746, 854, 855, 874, 883, 885, 887, 889, 892, 894, 896, 898, 900, 902, 904, 905, 906, 1719, 1720, 1721, 1722, 1723, 1724, 1746, 1748, 1749, 1879, 1880, 1885, 1896, 1903, 1904, 1910, 1912, 1913] },
        { joint: 'middle_03', kind: 2, o: [923.49, 1395.01, 15.31], s: [0.1086, -0.0804, 0.9908], a: [0.9937, 0.0383, -0.1058], n: [-0.0294, 0.996, 0.084], half: 5.00, root: -6.60, end: 6.20, tip: 7.87, c: [0.341, 0.007, -0.055, 0.045, 0.257, -1.553, -0.123, -0.022], bend: [-0.008, -0.00193, 0.11823, -0.00007, 0.00005, 0.00646, -0.25127, -0.03611, -0.0065, -0.00016, -0.00039, -0.00069],
          left: [6263, 6264, 6265, 6266, 6267, 6269, 6270, 6271, 6272, 6273, 6274, 6275, 6277, 6278, 6279, 6284, 6289, 6290, 6291, 6293, 6295, 6380, 6382, 6384, 6387, 6392, 6393, 6412, 6421, 6422, 6424, 6426, 6428, 6431, 6433, 6435, 6437, 6439, 6441, 6443, 6444, 7075, 7076, 7077, 7078, 7079, 7080, 7101, 7103, 7105, 7235, 7236, 7241, 7252, 7259, 7260, 7265, 7267, 7269], right: [948, 949, 950, 951, 953, 954, 955, 956, 957, 958, 959, 961, 962, 963, 964, 969, 974, 975, 976, 979, 980, 1065, 1068, 1069, 1072, 1077, 1078, 1097, 1106, 1108, 1110, 1112, 1115, 1117, 1119, 1121, 1123, 1125, 1127, 1128, 1129, 1760, 1761, 1762, 1763, 1764, 1765, 1787, 1789, 1790, 1920, 1921, 1926, 1937, 1944, 1945, 1951, 1953, 1954] },
        { joint: 'ring_03', kind: 1, o: [911.73, 1396.66, -4.73], s: [0.0899, -0.0677, 0.9936], a: [0.9957, 0.0276, -0.0882], n: [-0.0214, 0.9973, 0.0699], half: 4.80, root: -6.60, end: 5.70, tip: 7.28, c: [0.606, -0.035, -0.587, -0.062, -0.285, -1.836, -0.328, 0.176], bend: [0.03548, 0.00823, 0.12729, 0.00045, -0.00057, 0.00829, -0.40473, -0.06366, 0.01792, -0.00141, -0.00027, 0.00155],
          left: [6482, 6483, 6484, 6485, 6486, 6487, 6488, 6489, 6490, 6491, 6492, 6493, 6494, 6495, 6496, 6501, 6507, 6508, 6510, 6511, 6590, 6593, 6598, 6599, 6618, 6627, 6628, 6630, 6632, 6634, 6636, 6638, 6640, 6642, 6644, 6646, 6648, 6649, 7116, 7117, 7118, 7119, 7120, 7121, 7142, 7144, 7146, 7276, 7278, 7286, 7298, 7310, 7322, 7324, 7327], right: [1167, 1168, 1169, 1170, 1171, 1172, 1173, 1174, 1175, 1176, 1177, 1178, 1179, 1180, 1181, 1186, 1192, 1193, 1195, 1196, 1275, 1278, 1283, 1284, 1303, 1312, 1314, 1316, 1318, 1320, 1322, 1324, 1326, 1328, 1330, 1332, 1333, 1334, 1801, 1802, 1803, 1804, 1805, 1806, 1828, 1830, 1831, 1962, 1963, 1971, 1983, 1996, 2008, 2011, 2012] },
        { joint: 'pinky_03', kind: 1, o: [872.03, 1386, -42.32], s: [0.3911, -0.0637, 0.9181], a: [0.9178, -0.0466, -0.3942], n: [0.0679, 0.9969, 0.0403], half: 3.90, root: -5.00, end: 4.00, tip: 5.58, c: [0.18, -0.008, 0.811, 0.115, 0.112, -1.949, 0.454, -0.344], bend: [0.00934, 0.01361, 0.1506, 0.00111, 0.00082, 0.01474, -0.34118, -0.03005, 0.01391, 0.00293, 0.00091, 0.00122],
          left: [6689, 6690, 6691, 6693, 6694, 6695, 6696, 6697, 6698, 6699, 6700, 6702, 6703, 6704, 6705, 6710, 6715, 6716, 6717, 6718, 6719, 6720, 6722, 6806, 6808, 6809, 6810, 6813, 6818, 6819, 6838, 6847, 6848, 6850, 6852, 6855, 6857, 6859, 6861, 6863, 6865, 6867, 6869, 6870, 7157, 7158, 7159, 7160, 7161, 7162, 7181, 7182, 7183, 7185, 7187, 7335, 7336, 7341, 7351, 7352, 7359, 7360, 7365, 7367, 7369], right: [1374, 1375, 1377, 1378, 1379, 1380, 1381, 1382, 1383, 1384, 1386, 1387, 1388, 1389, 1390, 1395, 1400, 1401, 1402, 1403, 1404, 1406, 1407, 1492, 1493, 1494, 1495, 1498, 1503, 1504, 1523, 1532, 1534, 1536, 1539, 1541, 1543, 1545, 1547, 1549, 1551, 1553, 1554, 1555, 1842, 1843, 1844, 1845, 1846, 1847, 1866, 1867, 1869, 1871, 1872, 2020, 2021, 2026, 2036, 2037, 2044, 2045, 2051, 2053, 2054] },
        { joint: 'ball', kind: 4, o: [56.47, 12.95, 197.91], s: [-0.9711, 0.0282, 0.2371], a: [0.2132, -0.3443, 0.9143], n: [0.1074, 0.9384, 0.3284], half: 7.90, root: -8.80, end: 6.00, tip: 7.96, c: [0.171, 0.293, -0.059, 0.013, -0.091, 0.556, -0.096, -0.368], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9284, 9285, 9287, 9288, 9289, 9291, 9292, 9319, 9329, 9333, 9334, 9336, 9339, 9341, 9343, 9345, 9349, 9351, 9352, 9363, 9365, 9368, 9369, 9376, 9380, 9383, 9385, 9402, 9975, 9976, 9990, 9994, 9995, 9996, 9998, 9999], right: [4025, 4027, 4028, 4029, 4031, 4032, 4033, 4060, 4070, 4074, 4076, 4079, 4081, 4083, 4085, 4087, 4090, 4092, 4093, 4105, 4107, 4109, 4110, 4117, 4121, 4125, 4127, 4143, 4716, 4717, 4732, 4735, 4736, 4738, 4739, 4740] },
        { joint: 'ball', kind: 0, o: [76.74, 10.41, 200.98], s: [-0.9564, 0.1776, -0.2319], a: [-0.2812, -0.3448, 0.8956], n: [0.0791, 0.9217, 0.3797], half: 4.40, root: -5.00, end: 3.90, tip: 5.70, c: [0.005, 0.404, 0.4, -0.069, -0.092, 0.233, -0.293, -0.55], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9387, 9389, 9391, 9392, 9393, 9395, 9396, 9406, 9407, 9408, 9412, 9414, 9415, 9417, 9420, 9422, 9424, 9426, 9436, 9437, 9438, 9443, 9445, 9449, 9450, 9455, 9457, 9459, 10354, 10384, 10385, 10386, 10388, 10406, 10407, 10408, 10410], right: [4128, 4131, 4132, 4133, 4135, 4136, 4137, 4147, 4148, 4149, 4153, 4155, 4157, 4160, 4162, 4164, 4166, 4168, 4177, 4178, 4179, 4185, 4187, 4190, 4191, 4196, 4199, 4201, 5098, 5128, 5129, 5131, 5132, 5150, 5151, 5153, 5154] },
        { joint: 'ball', kind: 0, o: [93.33, 9.78, 192], s: [-0.9824, 0.1249, -0.1388], a: [-0.1592, -0.1717, 0.9722], n: [0.0976, 0.9772, 0.1886], half: 3.90, root: -3.90, end: 3.40, tip: 4.66, c: [-0.097, 0.464, 0.485, 0.033, -0.456, 0.878, -0.297, -0.955], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9398, 9603, 9604, 9605, 9607, 9608, 9609, 9611, 9612, 9622, 9623, 9624, 9630, 9631, 9633, 9636, 9638, 9640, 9642, 9651, 9652, 9653, 9654, 9657, 9659, 9661, 9665, 9666, 9669, 9671, 9673, 9675, 10345, 10393, 10425, 10426, 10428, 10440, 10441, 10442, 10444], right: [4140, 4344, 4345, 4347, 4348, 4349, 4351, 4352, 4353, 4363, 4364, 4365, 4371, 4373, 4376, 4378, 4380, 4382, 4384, 4392, 4393, 4394, 4395, 4398, 4401, 4403, 4406, 4407, 4410, 4412, 4415, 4417, 5089, 5137, 5169, 5171, 5172, 5184, 5185, 5187, 5188] },
        { joint: 'ball', kind: 0, o: [108.24, 7.95, 177.71], s: [-0.9378, 0.2696, -0.2187], a: [-0.2963, -0.293, 0.909], n: [0.181, 0.9173, 0.3547], half: 3.60, root: -3.10, end: 3.10, tip: 4.55, c: [-0.084, 0.512, 2.466, -0.083, -1.224, 0.227, -0.821, -0.624], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9769, 9770, 9771, 9773, 9774, 9775, 9777, 9778, 9783, 9784, 9788, 9789, 9790, 9794, 9797, 9799, 9802, 9804, 9806, 9808, 9817, 9818, 9819, 9820, 9821, 9824, 9825, 9827, 9831, 9832, 9837, 9839, 9841, 10349, 10364, 10374, 10379, 10399, 10401, 10402, 10416, 10418, 10419], right: [4510, 4511, 4513, 4514, 4515, 4517, 4518, 4519, 4524, 4525, 4529, 4530, 4531, 4535, 4539, 4542, 4544, 4546, 4548, 4550, 4558, 4559, 4560, 4561, 4562, 4565, 4567, 4569, 4572, 4573, 4578, 4581, 4583, 5093, 5108, 5118, 5123, 5144, 5145, 5146, 5161, 5162, 5163] },
        { joint: 'ball', kind: 0, o: [122.72, 4.83, 165.02], s: [-0.9427, 0.2577, -0.2118], a: [-0.2666, -0.2005, 0.9427], n: [0.2005, 0.9452, 0.2577], half: 3.20, root: -3.60, end: 3.00, tip: 4.53, c: [0.125, -0.06, -0.551, -0.016, 0.634, -0.197, 0, 0], bend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          left: [9903, 10450, 10452, 10453, 10454, 10466, 10470, 10473, 10476, 10478, 10480, 10482, 10484, 10495, 10496, 10501, 10503, 10508, 10513, 10515, 10517, 10579, 10590, 10592, 10594, 10595, 10596, 10598], right: [4645, 5195, 5196, 5197, 5198, 5210, 5214, 5219, 5221, 5223, 5225, 5227, 5229, 5239, 5240, 5246, 5248, 5252, 5257, 5260, 5262, 5323, 5334, 5337, 5338, 5339, 5341, 5342] },
    ],
};

export const POLISH = { red: 0xa3101c, cherry: 0x6d0a18, coral: 0xe2584a, rose: 0xc9707c, nude: 0xc89a86, mauve: 0x8d5f72, plum: 0x3f1730, navy: 0x16213f, green: 0x1f4a3a, black: 0x0d0c0e, white: 0xd3cec7 };
export const SHAPES = ['round', 'square', 'oval', 'almond'];
const NATURAL = { length: 0, shape: 'round', polish: null, gloss: null, toes: 'same' };
const none = (c) => c == null || c === false || c === 'none';
const CLEAR = 'clear', paints = (c) => c != null && c !== CLEAR;
const colourOf = (c) => { if (none(c)) return null; if (c === CLEAR) return c; if (typeof c === 'number' && Number.isFinite(c)) return c; if (c?.isColor) return c.getHex(); const s = String(c).trim().toLowerCase(); if (s in POLISH) return POLISH[s]; if (/^#?[0-9a-f]{6}$/.test(s)) return parseInt(s.replace('#', ''), 16); throw new Error(`[Bestiary] human nails: polish '${c}' (a colour as 0xa01020 or '#a01020', or ${CLEAR}, ${Object.keys(POLISH).join(', ')}; null = none)`); };

export function nailWish(o, had = NATURAL) {
    if (o == null) return { ...NATURAL };
    const w = { ...had }, odd = Object.keys(o).filter((k) => !(k in NATURAL)); if (odd.length) throw new Error(`[Bestiary] human nails: '${odd[0]}' (have: ${Object.keys(NATURAL).join(', ')})`);
    if (o.length !== undefined) { const l = o.length == null ? 0 : Number(o.length); if (!Number.isFinite(l)) throw new Error(`[Bestiary] human nails: length '${o.length}' (0 = short .. 1)`); w.length = Math.min(1, Math.max(0, l)); }
    if (o.shape !== undefined) { const s = o.shape ?? 'round'; if (!SHAPES.includes(s)) throw new Error(`[Bestiary] human nails: shape '${o.shape}' (have: ${SHAPES.join(', ')})`); w.shape = s; }
    if (o.polish !== undefined) w.polish = colourOf(o.polish);
    if (o.toes !== undefined) w.toes = o.toes === 'same' ? 'same' : colourOf(o.toes);
    if (o.gloss !== undefined) w.gloss = o.gloss == null || !Number.isFinite(+o.gloss) ? null : Math.min(1, Math.max(0, +o.gloss));
    return w;
}

const FREE = 0.6, MORE = 15, TOE = 0.5;
const ARC = { ROOT: 0.8, TOE: 0.5, P: 1.9, BED: 0.32, TAPER: 0.9, OVER: 0.7 };
const mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t)), ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const bow = (c, p) => 1 - Math.pow(Math.max(0, 1 - Math.pow(Math.abs(c), p)), 1 / p);

const steps = (i, m, k, p, turn = 0.55) => { if (i <= 0) return 0; if (i >= m) return 1; const r = Math.pow(Math.tan(0.5 * Math.PI * i / m) / k, p / (p - 1)); return (1 - turn) * Math.sin(0.5 * Math.PI * i / m) + turn * Math.pow(r / (1 + r), 1 / p); };

const ENDS = {
    round: (f, a) => ({ turn: 0.7, p: 2.2, b: a * mix(0.32, 0.66, f / 5), narrow: mix(1, 0.94, f / 10) }),
    square: (f, a) => ({ p: 6, b: a * mix(0.22, 0.18, f / 5), narrow: mix(1, 0.93, f / 12) }),
    oval: (f, a) => ({ turn: 0.9, p: 2.0, b: a * mix(0.34, 1.05, f / 7), narrow: mix(1, 0.90, f / 10) }),
    almond: (f, a) => ({ turn: 1, p: 1.75, b: a * mix(0.36, 1.7, f / 9), narrow: mix(1, 0.80, f / 10) }),
    toe: (f, a) => ({ p: 2.6, b: a * 0.27, narrow: 1 }),
};

const NET = { finger: { n: [8, 6, 6, 6, 12], back: 2 }, great: { n: [6, 6, 6, 6], back: 0 }, toe: { n: [6, 6, 6], back: 0 } };
for (const N of Object.values(NET)) { N.rows = N.n.length - 1; N.off = N.n.map((_, r) => N.n.slice(0, r).reduce((p, c) => p + c + 1, 0)); N.body = N.n.reduce((p, c) => p + c + 1, 0); N.rim = N.n[N.rows] + 1 + 2 * N.back; }

const far = { finger: { rows: [0, 2, 4], long: [0, 1, 2, 4], pick: { 0: [0, 1, 3, 4, 5, 7, 8], 4: [0, 2, 4, 6, 8, 10, 12] } }, great: { rows: [0, 1, 3], pick: { 0: [0, 1, 3, 5, 6], 1: [0, 1, 3, 5, 6], 3: [0, 1, 3, 5, 6] } }, toe: { rows: [0, 1, 2], pick: { 0: [0, 3, 6], 1: [0, 3, 6], 2: [0, 3, 6] } } };
const LIFT = { MID: 0.27, RIM: 0.07, LEAST: 0.11, LITTLE: 0.08, ROOT: 0.05, DIP: 0.6, ARCH: 1.12, BOW: 1 / 70, LIT: 1 / 40, BEND: 1 / 42, THICK: 0.38, TOE: 0.62, CLEAR: 0.1 };
const kindOf = (q) => (q.kind === 4 ? 'great' : q.kind === 0 ? 'toe' : 'finger');

const BLUNT = 0.35;
const rootOf = (q) => (q.kind === 0 || q.kind === 4 ? ARC.TOE : ARC.ROOT);
const RAIL = 9, rootSpot = (q, N, c) => { const m = N.n[0] / 2, i = Math.abs(c - m), x = steps(i, m, rootOf(q), ARC.P), u = q.root + rootOf(q) * q.half * (i ? bow(x, ARC.P) : BLUNT * bow(steps(1, m, rootOf(q), ARC.P), ARC.P)); return [(c < m ? -x : x) * q.half * mix(ARC.TAPER, 1, ease((u - q.root) / (ARC.OVER * (q.end - q.root)))), u]; };

const nets = new Map();
export function netOf(sex, P0, { pairs = [], list = [], P = P0 } = {}) {
    const T = TABLE[sex]; if (!T?.length) return null;
    if (nets.has(sex)) return nets.get(sex);
    const nails = [], n0 = P0.length / 3, X = new Float32Array(P0.length + 1.5 * pairs.length); let n = 0; X.set(P0);
    for (let i = 0; i < pairs.length / 2; i++) for (let c = 0; c < 3; c++) { const a = 3 * pairs[2 * i] + c, b = 3 * pairs[2 * i + 1] + c; X[3 * (n0 + i) + c] = 0.5 * (P0[a] + P0[b]) + (P[3 * (n0 + i) + c] - 0.5 * (P[a] + P[b]) || 0); }

    const x0 = Math.min(...T.slice(0, 5).map((q) => q.o[0])) / 1e3 - 0.02, z0 = Math.min(...T.slice(5).map((q) => q.o[2])) / 1e3 - 0.02, C = new Float64Array(4 * T.length), tris = Array.from({ length: 2 * T.length }, () => []), pts = Array.from({ length: 2 * T.length }, () => []); T.forEach((q, i) => C.set([q.o[0] / 1e3, q.o[1] / 1e3, q.o[2] / 1e3, (1.6 * q.half / 1e3 + 4e-3) ** 2], 4 * i));
    const sort = (v, what, to) => { const x = X[3 * v], y = X[3 * v + 1], z = X[3 * v + 2], ax = x < 0 ? -x : x, foot = y < 0.06; if (foot ? z < z0 : ax < x0) return; for (let i = foot ? 5 : 0, e = i + 5; i < e; i++) { const dx = ax - C[4 * i], dy = y - C[4 * i + 1], dz = z - C[4 * i + 2]; if (dx * dx + dy * dy + dz * dz < C[4 * i + 3]) to[(x < 0 ? T.length : 0) + i].push(what); } };
    for (let t = 0; t < list.length; t += 3) sort(list[t], t, tris); for (let i = 0; i < pairs.length / 2; i++) sort(n0 + i, n0 + i, pts);
    for (const side of [1, -1]) T.forEach((q, qi) => {
        const kind = kindOf(q), N = NET[kind], ids = side > 0 ? q.left : q.right, k = ids.length, local = (v) => { const x = [side * X[3 * v] * 1e3 - q.o[0], X[3 * v + 1] * 1e3 - q.o[1], X[3 * v + 2] * 1e3 - q.o[2]], d = (a) => x[0] * a[0] + x[1] * a[1] + x[2] * a[2]; return [d(q.s), d(q.a), d(q.n)]; };

        const L = Array.from(ids, local), m = [0, 0, 0, 0, 0]; for (const [s, u] of L) { m[0] += s * s; m[1] += s * u; m[2] += u * u; m[3] += s; m[4] += u; }
        const M = [m[0], m[1], m[3], m[1], m[2], m[4], m[3], m[4], k], D = M[0] * (M[4] * M[8] - M[5] * M[7]) - M[1] * (M[3] * M[8] - M[5] * M[6]) + M[2] * (M[3] * M[7] - M[4] * M[6]), I = [M[4] * M[8] - M[5] * M[7], M[2] * M[7] - M[1] * M[8], M[1] * M[5] - M[2] * M[4], M[5] * M[6] - M[3] * M[8], M[0] * M[8] - M[2] * M[6], M[2] * M[3] - M[0] * M[5], M[3] * M[7] - M[4] * M[6], M[1] * M[6] - M[0] * M[7], M[0] * M[4] - M[1] * M[3]].map((x) => x / D);
        const W = new Float64Array(4 * k); L.forEach(([s, u, z], i) => { W[4 * i] = I[0] * s + I[1] * u + I[2]; W[4 * i + 1] = I[3] * s + I[4] * u + I[5]; W[4 * i + 2] = I[6] * s + I[7] * u + I[8]; W[4 * i + 3] = z; });
        const under = Array.from(ids); for (const v of pts[(side > 0 ? 0 : T.length) + qi]) { const m = local(v); if (Math.abs(m[0]) < q.half && m[1] > q.root && m[1] < q.end + 0.3 && m[2] > -4) under.push(v); }

        const seat = (at) => ({ at, z: -1e9, v: null, w: null }), seats = Array.from({ length: N.n[0] + 1 }, (_, c) => seat(rootSpot(q, N, c))), from = q.root + rootOf(q) * q.half, to = q.end - 0.25 * q.half;
        for (const sg of [-1, 1]) for (let j = 0; j < RAIL; j++) { const u = from + (to - from) * j / (RAIL - 1); seats.push(seat([sg * q.half * mix(ARC.TAPER, 1, ease((u - q.root) / (ARC.OVER * (q.end - q.root)))), u])); }
        const V = new Float64Array(9), ax = [q.s, q.a, q.n].flat();
        for (const t of tris[(side > 0 ? 0 : T.length) + qi]) {
            for (let j = 0; j < 3; j++) { const w = 3 * list[t + j], x = side * X[w] * 1e3 - q.o[0], y = X[w + 1] * 1e3 - q.o[1], z = X[w + 2] * 1e3 - q.o[2]; for (let c = 0; c < 3; c++) V[3 * j + c] = x * ax[3 * c] + y * ax[3 * c + 1] + z * ax[3 * c + 2]; }
            const x1 = V[3] - V[0], y1 = V[4] - V[1], x2 = V[6] - V[0], y2 = V[7] - V[1], d = x1 * y2 - x2 * y1; if (Math.abs(d) < 1e-6) continue;
            const s0 = Math.min(V[0], V[3], V[6]) - 1e-3, s1 = Math.max(V[0], V[3], V[6]) + 1e-3, u0 = Math.min(V[1], V[4], V[7]) - 1e-3, u1 = Math.max(V[1], V[4], V[7]) + 1e-3; if (s0 > q.half || s1 < -q.half || u0 > q.end || u1 < q.root) continue;
            for (let j = 0; j < seats.length; j++) { const g = seats[j], gx = g.at[0], gy = g.at[1]; if (gx < s0 || gx > s1 || gy < u0 || gy > u1) continue; const x = gx - V[0], y = gy - V[1], p = (x * y2 - x2 * y) / d, r = (x1 * y - x * y1) / d, z = V[2] + p * (V[5] - V[2]) + r * (V[8] - V[2]); if (p > -1e-6 && r > -1e-6 && p + r < 1.000001 && z > g.z && z < 3) { g.z = z; g.v = [list[t], list[t + 1], list[t + 2]]; g.w = [1 - p - r, p, r]; } }
        }
        const points = N.body + 2 * N.rim; nails.push({ q, side, kind, N, id: nails.length, first: n, points, ids: Int32Array.from(ids), under: Int32Array.from(under), W, seats }); n += points;
    });
    const net = { sex, n, nails, lists: new Map(), count: P0.length / 3 }; nets.set(sex, net); return net;
}

export function listOf(net, near, light, long = false) {
    const key = (near * 1048576 + light) * (long ? -1 : 1); if (net.lists.has(key)) return net.lists.get(key);
    const F = []; net.nails.forEach((e, i) => {
        const full = (near >> i) & 1; if (!full && !((light >> i) & 1)) return;
        const { N, first, side } = e, L = far[e.kind], all = (n) => Array.from({ length: n + 1 }, (_, k) => k), R = full ? all(N.rows) : (long && L.long) || L.rows, row = (r) => ((full ? null : L.pick[r]) ?? all(N.n[r])).map((c) => first + N.off[r] + c), tri = (a, b, c, w) => (side * w > 0 ? F.push(a, b, c) : F.push(a, c, b));

        for (let r = 0; r + 1 < R.length; r++) { const A = row(R[r]), B = row(R[r + 1]), n = A.length >> 1, m = B.length >> 1; for (const w of [1, -1]) for (let i = 0, j = 0; i < n || j < m;) if (j === m || (i < n && (i + 1) * m <= (j + 1) * n)) { tri(A[n + w * i], A[n + w * (i + 1)], B[m + w * j], w); i++; } else { tri(A[n + w * i], B[m + w * (j + 1)], B[m + w * j], w); j++; } }
        const top = first + N.body, low = top + N.rim, S = full ? all(N.rim - 1) : L.pick[N.rows].map((c) => c + N.back);
        for (let k = 0; k + 1 < S.length; k++) { tri(top + S[k], top + S[k + 1], low + S[k + 1], 1); tri(top + S[k], low + S[k + 1], low + S[k], 1); }
    });
    if (!F.length) F.push(0, 0, 0);
    const a = new THREE.BufferAttribute(Uint16Array.from(F), 1); a.name = 'nails'; net.lists.set(key, a); return a;
}
const EDGE = 1.97;

export function layNails(net, P, wish, pos, nrm, tag, hands = false) {
    const S = [0, 0, 0], A = [0, 0, 0], N = [0, 0, 0], B = [0, 0, 0];
    for (const e of net.nails) {
        const { q, side, ids, under, seats, W, N: M, first } = e, k = ids.length, toe = q.kind === 0 || q.kind === 4; if (toe && hands) continue;

        S.fill(0); A.fill(0); B.fill(0); N.fill(0);
        for (let turn = 0; turn < 3; turn++) {
            const s = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0];
            for (let i = 0; i < k; i++) { const v = 3 * ids[i], w = 4 * i, z = W[w + 3]; for (let c = 0; c < 3; c++) { const x = P[v + c] - N[c] * z; s[c] += W[w] * x; a[c] += W[w + 1] * x; b[c] += W[w + 2] * x; } }
            for (let c = 0; c < 3; c++) { S[c] = s[c]; A[c] = a[c]; B[c] = b[c]; }
            const x = S[1] * A[2] - S[2] * A[1], y = S[2] * A[0] - S[0] * A[2], z = S[0] * A[1] - S[1] * A[0], l = side * Math.hypot(S[0], S[1], S[2]) / (Math.hypot(x, y, z) || 1); N[0] = x * l; N[1] = y * l; N[2] = z * l;
        }

        const a = q.half, free = toe ? TOE : FREE + MORE * wish.length, bed = q.end - (toe ? TOE : FREE), end = bed + free, E = ENDS[toe ? 'toe' : wish.shape](free, a), hb = Math.min(E.b, free + ARC.BED * a), root = q.root, long = end - root, thick = toe ? LIFT.TOE : LIFT.THICK, c8 = q.c;

        const near = [0, 0.9, 0.55 * long, long - 0.9, long], over_ = [0, 0.42 * (bed - root), bed - root - 0.4, long - 0.45 * free, long], at = M.rows === 4 ? near.map((x, i) => mix(x, over_[i], (free - FREE) / 2.5)) : M.rows === 3 ? [0, Math.min(0.8, 0.2 * long), 0.6 * long, long] : [0, 0.42 * long, long];
        const put = (i, s, u, up, ns, nu, nn, f, rim) => {
            const o = 3 * i, z = up; for (let c = 0; c < 3; c++) pos[o + c] = S[c] * s + A[c] * u + N[c] * z + B[c];
            let x = 0, y = 0, d = 0; { const ls = S[0] ** 2 + S[1] ** 2 + S[2] ** 2, la = A[0] ** 2 + A[1] ** 2 + A[2] ** 2, ln = N[0] ** 2 + N[1] ** 2 + N[2] ** 2; x = S[0] * ns / ls + A[0] * nu / la + N[0] * nn / ln; y = S[1] * ns / ls + A[1] * nu / la + N[1] * nn / ln; d = S[2] * ns / ls + A[2] * nu / la + N[2] * nn / ln; } const l = Math.hypot(x, y, d) || 1; nrm[o] = x / l; nrm[o + 1] = y / l; nrm[o + 2] = d / l;
            tag[4 * i] = s; tag[4 * i + 1] = u - root; tag[4 * i + 2] = f; tag[4 * i + 3] = 4 * e.id + (rim === EDGE ? EDGE : Math.min(1.9, Math.max(0, rim)));
        };

        const last_ = q.end - 1.4, mid = 0.5 * (root + q.end), height = (s, u) => { const x = s / 6, v = Math.min(u, last_), y = v / 6, z = c8[0] + c8[1] * y + c8[2] * y * y + c8[3] * x + c8[4] * x * y + c8[5] * x * x + c8[6] * x * x * y + c8[7] * x ** 4, m = u - v, w = Math.min(u, q.end) - mid, z1 = z + 0.5 * LIFT.BOW * (0.3 * a * a - w * w); return m > 0 ? z1 + m * slopeU(s, last_) - 0.5 * LIFT.BEND * m * m : z1; };
        const slopeU = (s, v) => { const x = s / 6, y = v / 6; return Math.max(-0.10, (c8[1] + 2 * c8[2] * y + c8[4] * x + c8[6] * x * x) / 6); };
        const slopes = (s, u) => { const x = s / 6, v = Math.min(u, last_), y = v / 6; return [((c8[3] + c8[4] * y + 2 * c8[5] * x + 2 * c8[6] * x * y + 4 * c8[7] * x ** 3) / 6 - 2 * (LIFT.MID - LIFT.RIM) * s / (a * a)) * LIFT.ARCH, (u > last_ ? slopeU(s, last_) - LIFT.BEND * (u - last_) : (c8[1] + 2 * c8[2] * y + c8[4] * x + c8[6] * x * x) / 6) - LIFT.LIT * (Math.min(u, q.end) - mid)]; };

        const wide = (u) => a * mix(ARC.TAPER, 1, ease((u - root) / (ARC.OVER * (q.end - root)))) * mix(1, E.narrow, ease((u - bed + 0.3 * a) / Math.max(1, free + 0.3 * a))), rests = (s, u) => height(s, u) + mix(LIFT.MID, LIFT.RIM + (toe ? LIFT.CLEAR : 0), (s / a) ** 2);
        let up = 0; { const ls = S[0] ** 2 + S[1] ** 2 + S[2] ** 2, la = A[0] ** 2 + A[1] ** 2 + A[2] ** 2, ln = N[0] ** 2 + N[1] ** 2 + N[2] ** 2; for (let i = 0; i < under.length; i++) { const v = 3 * under[i]; if (v >= P.length) break; const x = P[v] - B[0], y = P[v + 1] - B[1], z = P[v + 2] - B[2], s = (x * S[0] + y * S[1] + z * S[2]) / ls, u = (x * A[0] + y * A[1] + z * A[2]) / la, t = Math.abs(s) / a; if (t > 0.96 || u < root + 0.4 || u > q.end) continue;
            const u0 = root + rootOf(q) * a * bow(Math.min(1, t), ARC.P), u1 = end - hb * bow(Math.min(1, t), E.p), v_ = (u - u0) / (u1 - u0) * long; let r = 0; while (r < M.rows - 1 && v_ > at[r + 1]) r++; const w = (v_ - at[r]) / (at[r + 1] - at[r]), ua = u0 + (u1 - u0) * at[r] / long, ub = u0 + (u1 - u0) * at[r + 1] / long; if (w < 0 || w > 1.001) continue;
            const lies = (1 - w) * (r ? rests(s, ua) : height(s, ua) + LIFT.ROOT) + w * rests(s, ub), miss = (x * N[0] + y * N[1] + z * N[2]) / ln - lies + LIFT.LEAST + (toe || a > 4 ? 0 : LIFT.LITTLE); up = Math.max(up, r ? miss : miss / Math.max(w, 0.4)); } up = Math.min(up, 0.35); }
        const onSkin = (g) => { if (!g.v) return null; const ln = N[0] ** 2 + N[1] ** 2 + N[2] ** 2; let z = LIFT.ROOT + (toe ? LIFT.CLEAR : 0); for (let j = 0; j < 3; j++) { const v = 3 * g.v[j]; if (v >= P.length) return null; z += g.w[j] * ((P[v] - B[0]) * N[0] + (P[v + 1] - B[1]) * N[1] + (P[v + 2] - B[2]) * N[2]) / ln; } return z; };
        const w0 = M.n[0] + 1, rails = [0, 1].map((k_) => { const z = seats.slice(w0 + k_ * RAIL, w0 + (k_ + 1) * RAIL).map(onSkin); return z.includes(null) ? null : z; }), from = root + rootOf(q) * a, to = q.end - 0.25 * a;
        const more = [new Float64Array(M.rows + 1), new Float64Array(M.rows + 1)], atSide = (row, c, s, u, z) => { const k_ = c === 0 ? 0 : 1, r = c === 0 || c === M.n[row] ? rails[k_] : null; if (!r) return z; const x = Math.min(RAIL - 1.001, Math.max(0, (u - from) / (to - from) * (RAIL - 1))), i = Math.floor(x); return more[k_][row] + mix(Math.max(r[i] + (r[i + 1] - r[i]) * (x - i), z - 0.3), z, ease((u - to + 0.75 * a) / (0.7 * a))); };
        const over = (s, u, rootward) => { const x = Math.min(1, Math.abs(s) / a), d = ease(rootward / LIFT.DIP); return mix(LIFT.ROOT, up + mix(LIFT.MID, LIFT.RIM + (toe ? LIFT.CLEAR : 0), x * x), d); };
        const across = (row, c, t) => { const m = M.n[row] / 2, i = Math.abs(c - m), x = mix(steps(i, m, rootOf(q), ARC.P), steps(i, m, hb / a, E.p, E.turn), t); return c < m ? -x : x; };
        const spot = (row, c) => { const t = at[row] / long, x = across(row, c, t), mid_ = 2 * c === M.n[row], u0 = root + rootOf(q) * a * (mid_ ? BLUNT * bow(across(row, c + 1, 0), ARC.P) : bow(x, ARC.P)), u1 = end - hb * (mid_ ? (toe ? BLUNT : 0.12) * bow(across(row, c + 1, 1), E.p) : bow(x, E.p)), u = u0 + (u1 - u0) * t, s = x * wide(u); return [x, s, u, u - u0]; };

        rails.forEach((rail, k_) => { if (!rail) return; const R = M.n.map((n, r) => { const [, s, u, back] = spot(r, k_ ? n : 0); return [u, atSide(r, k_ ? n : 0, s, u, height(s, u) + over(s, u, back))]; }); for (let r = 0; r < M.rows; r++) for (let j = 0; j < RAIL; j++) { const u = from + (to - from) * j / (RAIL - 1), t = (u - R[r][0]) / (R[r + 1][0] - R[r][0]); if (t <= 0 || t >= 1 || u > to - 0.6 * a) continue; const miss = rail[j] - (R[r][1] + (R[r + 1][1] - R[r][1]) * t); if (miss > 0) for (const q_ of [r, r + 1]) more[k_][q_] = Math.min(0.25, Math.max(more[k_][q_], miss)); } });
        const beyond = (s, u) => u - (bed - (toe ? hb * bow(Math.min(1, s / a), E.p) : ARC.BED * a * bow(Math.min(1, s / a), ARC.P)));
        let i = first;
        for (let r = 0; r <= M.rows; r++) for (let c = 0; c <= M.n[r]; c++, i++) {
            const [x, s, u, back] = spot(r, c), [zs, zu] = slopes(s, u), k_ = c === 0 ? 0 : c === M.n[r] ? 1 : -1, z = (r ? null : (onSkin(seats[c]) ?? NaN) + (k_ < 0 ? 0 : more[k_][0])) || atSide(r, c, s, u, height(s, u) + over(s, u, back)); put(i, s, u, z, -zs, -zu, 1, beyond(s, u), Math.min(back, wide(u) - Math.abs(s)));
        }

        const way = []; for (let k2 = M.back; k2 > 0; k2--) way.push([0, M.rows - k2]); for (let c = 0; c <= M.n[M.rows]; c++) way.push([c, M.rows]); for (let k2 = 1; k2 <= M.back; k2++) way.push([M.n[M.rows - k2], M.rows - k2]);
        const seat = way.map(([c, r]) => spot(r, c)), top = first + M.body;
        way.forEach(([c, r], j) => {
            const [x, s, u, back] = seat[j], p = seat[Math.max(0, j - 1)], g = seat[Math.min(seat.length - 1, j + 1)]; let ox = -(g[2] - p[2]), ou = g[1] - p[1]; { const l = Math.hypot(ox, ou) || 1; ox /= l; ou /= l; }
            const [zs, zu] = slopes(s, u), z = atSide(r, c, s, u, height(s, u) + over(s, u, back)), f = beyond(s, u), k3 = M.back ? Math.min(j, way.length - 1 - j) : 2, t_ = thick * (k3 === 0 ? 0.1 : k3 === 1 ? 0.75 : 1);
            put(top + j, s, u, z, 0.6 * ox - 0.8 * zs, 0.6 * ou - 0.8 * zu, 0.8, f, EDGE); put(top + M.rim + j, s - 0.05 * ox, u - 0.05 * ou, z - t_, 0.85 * ox - 0.3 * zs, 0.85 * ou - 0.3 * zu, 0.3, f, EDGE);
        });
    }
}

export const nailUniforms = () => ({ hands: THREE.uniform(new THREE.Color(0, 0, 0)), toes: THREE.uniform(new THREE.Color(0, 0, 0)), wear: THREE.uniform(new THREE.Vector4(0, 0, SHINE.ROUGH(SHINE.OWN), SHINE.ROUGH(SHINE.OWN))), plates: THREE.uniform(0) });
const SHINE = { OWN: 0.45, WORN: 0.92, ROUGH: (g) => 0.42 - 0.34 * g };

const MOONS = [[-9, 0, 3.6], [0.9, 0.35, 4.4], [1.8, 0.6, 5.1], [3.5, 1, 6.4], [2.6, 0.55, 7.4]];

export const FOLD = { MIDDLE: 0.6, HIGH: [0.28, 0.17], RED: [0.45, 0.75, 0.9], TOP: [0.95, 1.3], OUT: [3.4, 4.6], GROOVE: 0.16, SHADE: [0.74, 0.61, 0.55], ROOT: [0.93, 0.87, 0.83], DARK: 0.25, FADE: [0.9, 0.35] };
const MOON_OF = (kind) => MOONS[kind];

export function nailsHere(sex, p, fw, { at, mid, plates = null }) {
    const { vec3, vec4, float, int, mix, smoothstep, step, dot, cross, pow, exp, Fn, If, select, uniformArray, mat4 } = THREE, T = TABLE[sex], V = THREE.Vector4, rows = [];
    T.forEach((q, i) => { const m = i < 5 ? mid[[4, 0, 1, 2, 3][i]].map((x, k) => x + at[k]) : q.o, [high, seen] = MOON_OF(q.kind); const b = q.bend; rows.push(new V(...q.o, q.half), new V(...q.s, q.root), new V(...q.a, q.end), new V(b[0], b[1], b[2], b[3]), new V(b[4], b[5], b[10], b[11]), new V(b[6], b[7], b[8], b[9]), new V(...m, high > 0 ? high + 100 * Math.round(100 * seen) : 0)); });
    const table = uniformArray(rows, 'vec4'), x0 = Math.min(...T.slice(0, 5).map((q) => q.o[0])) - 15, z0 = Math.min(...T.slice(5).map((q) => q.o[2])) - 15, k = sex === 'M' ? 1.08 : 1, row = (i, n) => table.element(i.add(int(n)));
    const R = Fn(() => {
        const A = vec4(0, 0, 0, 0).toVar(), B = vec4(0, 0, 0, 0).toVar(), e = vec3(p.x.abs(), p.y, p.z).toVar(), foot = e.y.lessThan(45.0);
        If(foot.and(e.z.greaterThan(z0)).or(e.x.greaterThan(x0)), () => {
            const first = select(foot, int(35), int(0)).toVar(), near = float(1.0e6).toVar(), n = int(0).toVar();
            for (let i = 0; i < 5; i++) { const j = first.add(int(7 * i)).toVar(), c = row(j, 0), q = e.sub(c.xyz), d = dot(q, q).div(c.w.mul(c.w)).toVar(); If(d.lessThan(near), () => { near.assign(d); n.assign(j); }); }
            const C = row(n, 0).toVar(), S = row(n, 1).toVar(), D = row(n, 2).toVar(), G = row(n, 6).toVar(), Q = row(n, 4).toVar(), q = e.sub(C.xyz).toVar(), y = dot(q, S.xyz).toVar(), x = dot(q, D.xyz).toVar(), W = vec4(1.0, x, y, x.mul(x)).toVar(),
                yy = y.mul(y).toVar(), xy = x.mul(y).toVar(), s = y.add(dot(row(n, 3), W)).add(Q.x.mul(yy)).add(Q.y.mul(xy)).toVar(), u = x.add(dot(row(n, 5), W)).add(Q.z.mul(yy)).add(Q.w.mul(xy)).toVar(),
                a = C.w.mul(mix(float(ARC.TAPER), float(1.0), smoothstep(0.0, ARC.OVER, u.sub(S.w).div(D.w.sub(S.w))))).toVar(), br = a.mul(select(foot, float(ARC.TOE), float(ARC.ROOT))).toVar(), bf = a.mul(ARC.BED);

            const behind = S.w.add(br).sub(u).div(br).max(0.0).toVar(), ahead = u.sub(D.w.sub(bf)).div(bf).max(0.0).toVar(), pq = pow(s.abs().div(a), ARC.P).toVar(), pv = pow(behind.max(ahead), ARC.P).toVar(), sum = pq.add(pv).max(1.0e-4).toVar();
            const d = pow(sum, 1 / ARC.P).sub(1.0).mul(pq.mul(a).add(pv.mul(mix(br, bf, step(0.0, u)))).div(sum)).toVar(), low = dot(q, cross(S.xyz, D.xyz)).add(s.mul(s).div(a).mul(0.33)).toVar(), top = smoothstep(-1.9, -1.5, low),
                w = fw.mul(0.5).max(0.06), sides = smoothstep(-1.3, 0.5, u.sub(D.w.sub(bf)).div(bf)).oneMinus().toVar(), root = smoothstep(0.0, 0.9, behind).toVar();
            const seen = G.w.div(100.0).floor().toVar(), high = G.w.sub(seen.mul(100.0)).toVar();

            const bare = plates ? plates.mul(smoothstep(0.15, 0.6, ahead).max(smoothstep(0.62, 0.86, s.abs().div(a)).mul(smoothstep(-4.0, -2.0, u.sub(D.w.sub(bf)))))).mul(smoothstep(0.5, 0.2, fw)).oneMinus() : float(1.0);
            const less = plates ? plates.mul(root.oneMinus()).mul(smoothstep(0.5, 0.2, fw)).mul(0.3) : float(0.0);
            A.x.assign(smoothstep(w, w.negate(), d.add(less)).mul(top).mul(bare));
            A.y.assign(smoothstep(0.45, -0.45, u.sub(S.w).add(s.mul(s).mul(high).div(a.mul(a).mul(0.62))).sub(high)).mul(seen.div(100.0)).mul(A.x));
            A.z.assign(smoothstep(w.negate(), w, d.add(FREE)).mul(smoothstep(0.12, 0.6, ahead)));
            const m = e.sub(G.xyz); A.w.assign(smoothstep((10.4 * k) ** 2, (8.4 * k) ** 2, dot(m, m)));
            const clear = smoothstep(FOLD.FADE[0], FOLD.FADE[1], fw), deep = a.mul(-0.33).sub(0.6).sub(dot(q, cross(S.xyz, D.xyz))).max(0.0), out = d.max(0.0), dr = out.mul(out).add(deep.mul(deep)).sqrt().toVar(),
                t0 = mix(float(FOLD.TOP[0]), float(FOLD.TOP[1]), root), g = d.div(mix(float(0.22), float(FOLD.GROOVE), step(0.0, d))), wide = d.div(0.75), c = d.sub(0.34).div(0.17);
            B.x.assign(smoothstep(-0.12, t0, dr).mul(smoothstep(t0, mix(float(FOLD.OUT[0]), float(FOLD.OUT[1]), root), dr).oneMinus()).mul(sides).mul(clear).mul(mix(float(FOLD.HIGH[0]), float(FOLD.HIGH[1]), root)));
            B.y.assign(mix(exp(g.mul(g).negate()).mul(0.6).add(exp(wide.mul(wide).negate()).mul(0.4)), exp(g.mul(g).negate()), step(0.0, d)).mul(sides.mul(0.75).add(0.25)).mul(clear).mul(top).mul(root.mul(smoothstep(0.7, 0.15, s.abs().div(a))).mul(FOLD.MIDDLE).oneMinus()));
            B.z.assign(exp(c.mul(c).negate()).mul(root).mul(clear).mul(top));
            B.w.assign(smoothstep(0.1, 0.5, d).mul(smoothstep(1.0, 3.0, d).oneMinus()).mul(root).mul(clear).mul(top));
        });
        return mat4(A, B, vec4(0, 0, 0, 0), vec4(0, 0, 0, 0));
    })().toVar(), A = R.element(0), B = R.element(1), foot = step(p.y, float(45.0));
    return { on: A.x, moon: A.y, edge: A.z, fold: A.w.max(foot), rise: B.x, groove: B.y, dry: B.z, dusk: B.w, foot };
}

function plateMaterial(HS, U, lut, each) {
    const { attribute, texture, uniformArray, int, vec2, vec3, float, mix, smoothstep, step, select, floor, sqrt, log2, exp, exp2, fwidth, sin, positionView, normalView, normalViewGeometry, faceDirection } = THREE, K = HS.K, C = HS.NAILS, m = new HS.SkinNodeMaterial();
    const tag = attribute('_nail', 'vec4'), s = tag.x, u = tag.y, id = floor(tag.w.add(0.05).div(4.0)).toVar(), f = tag.z.add(sin(s.mul(1.15).add(id.mul(1.7))).mul(0.06)).add(sin(s.mul(2.7).add(id)).mul(0.03)).toVar(),
         rim = tag.w.sub(id.mul(4.0)), all = uniformArray(each, 'vec4'), own_ = all.element(int(id)).toVar(), line = all.element(int(id).add(int(each.length / 2))).toVar(), toe = own_.w.greaterThan(0.5), fw = fwidth(vec2(s, u)).length().mul(0.7).toVar();

    const mel = U.melanin.mul(smoothstep(1.8, 0.1, rim).mul(PLATE.PIGMENT[1]).add(PLATE.PIGMENT[0])).toVar(), dark = smoothstep(PLATE.DEEP[0], PLATE.DEEP[1], U.melanin), more = U.melanin.mul(C.BLOOD[1]).add(C.BLOOD[0]), z = log2(more), T5 = K.R5A?.T5, blood = U.blood.mul(more).mul(U.flush.add(1.0)).mul(T5 ? exp2(z.sub(T5.REF.BODY).clamp(0.0, T5.CAP.BODY).mul(T5.GAIN).add(0.75 * T5.THIN).mul(smoothstep(T5.LIP_B[0], T5.LIP_B[1], z).oneMinus())) : 1.0);
    const uMel = sqrt(mel.div(K.MEL_MAX).clamp(0.0, 1.0)), vBlood = sqrt(blood.div(K.BLOOD_MAX).clamp(0.0, 1.0)), DY = K.LOOK?.DARK_YELLOW; let bed = texture(lut.albedo, vec2(uMel, vBlood)).rgb;
    if (DY && lut.lip) bed = bed.mul(exp(vec3(...DY.K).mul(mel.sub(DY.FROM).mul(DY.PER).clamp(0.0, DY.MOST)).negate()));

    const old = U.skinAgeA ? U.skinAgeA.x : float(0.0), w = fw.mul(0.6).max(0.11), free = smoothstep(w.negate(), w, f).toVar(), off = smoothstep(0.6, 2.6, f).toVar(), high = own_.x, half = own_.z;
    const moon = smoothstep(0.45, -0.45, u.add(s.mul(s).mul(high.max(0.0)).div(half.mul(half).mul(0.62))).sub(high)).mul(own_.y).mul(dark.mul(C.MOONLESS).oneMinus()), band = smoothstep(-1.5, -0.7, f).mul(free.oneMinus()), edge_ = rim.div(0.22), wide_ = rim.div(0.75), lit = smoothstep(half.mul(0.7), half.mul(0.15), s.abs()).mul(smoothstep(3.2, 1.2, u)).mul(FOLD.MIDDLE).oneMinus(), side = exp(edge_.mul(edge_).negate()).mul(0.6).add(exp(wide_.mul(wide_).negate()).mul(0.4)).mul(free.oneMinus()).mul(lit);
    const cloud = sin(s.mul(0.9).add(id.mul(2.1))).mul(sin(u.mul(0.55).add(id))).mul(0.05).add(sin(s.mul(3.1).add(id.mul(1.3)).add(sin(u.mul(0.3)))).mul(0.018)).add(1.0);
    const along = smoothstep(0.15, 0.85, u.div(u.sub(f).max(1.0)));
    const own = bed.mul(cloud).mul(mix(vec3(...PLATE.PALE), vec3(...PLATE.ROSE), along)).mul(mix(vec3(1.0), vec3(...C.MOON), moon)).mul(mix(vec3(1.0), vec3(...PLATE.BAND), band)), horn = mix(bed.mul(vec3(...C.EDGE)), vec3(...PLATE.HORN), smoothstep(0.3, 2.0, f));
    const polish = select(toe, U.nail.toes, U.nail.hands), worn = select(toe, U.nail.wear.y, U.nail.wear.x), rough = select(toe, U.nail.wear.w, U.nail.wear.z), to = s.sub(line.x).mul(line.y), streak = exp(to.mul(to).negate()).mul(line.z).mul(dark).mul(old.mul(0.4).add(0.6)), alb = mix(mix(own, horn, free).mul(exp(vec3(...PLATE.STREAK).mul(streak.negate()))).mul(mix(vec3(1.0), vec3(...PLATE.OLD), old)).mul(U.tint), polish, worn).mul(mix(vec3(1.0), vec3(...FOLD.SHADE), side)).toVar();
    m.colorNode = alb;

    const fade = (l) => smoothstep(l * 0.5, l * 0.2, fw), ph = id.mul(1.9), slope = sin(s.mul(4.7).add(ph)).mul(0.45).mul(fade(1.34)).add(sin(s.mul(8.9).add(ph.mul(2.3)).add(sin(u.mul(0.45)).mul(0.2))).mul(0.6).mul(fade(0.71))).add(sin(s.mul(15.1).add(ph.mul(3.1))).mul(0.4).mul(fade(0.42))).mul(old.mul(PLATE.RIDGE[1]).add(PLATE.RIDGE[0])).mul(worn.mul(0.75).oneMinus());
    const px = positionView.dFdx(), py = positionView.dFdy(), r1 = py.cross(normalView), r2 = normalView.cross(px), det = px.dot(r1), way = r1.mul(s.dFdx()).add(r2.mul(s.dFdy())).div(det.abs().max(1.0e-14)).mul(det.sign()).mul(1.0e-3);
    m.normalNode = normalView.sub(way.mul(slope)).normalize();
    const dx = normalView.dFdx(), dy = normalView.dFdy(), rz = mix(rough.add(old.mul(0.07).mul(worn.oneMinus())), float(0.5), step(1.93, rim).mul(worn.oneMinus()));
    m.roughnessNode = rz.pow(4.0).add(dx.dot(dx).add(dy.dot(dy)).mul(2.0 * K.SAA_SIGMA2).min(K.SAA_KAPPA)).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0); m.aoNode = side.mul(FOLD.DARK).oneMinus(); m.ior = PLATE.IOR; m.specularIntensity = 1.0; m.side = THREE.DoubleSide;
    const thick = mix(float(8.7), float(0.5), off).add(worn.mul(30.0)), open = off.mul(worn.oneMinus());
    m.skin = { lut, diffuse: alb, f0: vec3(((PLATE.IOR - 1) / (PLATE.IOR + 1)) ** 2), uMel: mix(uMel, float(0.10), free), vBlood: mix(vBlood, float(0.03), free), curv: float(0.004), thickMM: thick, thickM: thick.mul(1e-3), through: mix(float(1.0), float(PLATE.THROUGH), open), ao: m.aoNode, cornerSky: null, echo: null, aoDirect: m.aoNode, msFloor: null, faceFilm: null, combPoint: null, nGeo: normalViewGeometry.mul(faceDirection), asLit: worn, shown: U.skinShown || null, nDiff: null, lobeMix: null, specVis: null, cavity: null, fuzz: null, fuzzRough: null, fuzzFres: null,
        mouthMask: null, mouthDirectFn: null, mouthShade: null, rollLit: null, lipMask: null, lipBehind: null };
    m.name = 'human_nails'; m.userData.bestiary = 'human_nails'; return m;
}
export const PLATE = { PIGMENT: [0.37, 0.20], DEEP: [0.14, 0.42], STREAK: [0.30, 0.44, 0.68], IOR: 1.5, THROUGH: 0.2, HORN: [0.65, 0.57, 0.46], PALE: [1.03, 1.07, 1.07], ROSE: [0.99, 0.955, 0.95], BAND: [0.93, 0.87, 0.84], OLD: [0.97, 0.91, 0.76], RIDGE: [0.012, 0.055] };

export const NEAR = { FULL: 1.5, LIGHT: 0.85, LONG: 0, PLAY: 0.13, PIXELS: 3 };
const LINED = { thumb_03: 0.6, index_03: 0.5, middle_03: 0.4, ring_03: 0.25, pinky_03: 0.2 };

export function installNails(h, { body, sex, U, lut, HS, ends, wish }) {
    const g0 = body?.geometry, a0 = g0?.attributes.position, T = TABLE[sex]; if (!a0 || a0.isInterleavedBufferAttribute || !T?.length || !U.nail) return null;
    const count = a0.count, base = (nets.get(sex) ? null : Float32Array.from((g0.attributes._restbase && !g0.attributes._restbase.isInterleavedBufferAttribute ? g0.attributes._restbase : a0).array.subarray(0, 3 * count)));
    if (base && !ends(base, base.slice())) return null;
    const F = g0.userData.fineEnds, net = netOf(sex, base, { pairs: F?.pairs, list: (F?.index ?? g0.index)?.array, P: a0.array }); if (!net || net.count !== count) return null;
    const names = new Map(body.skeleton.bones.map((b, i) => [b.name, i])), joint = net.nails.map((e) => names.get(`${e.q.joint}_${e.side > 0 ? 'L' : 'R'}`)); if (joint.some((j) => j === undefined)) return null;
    const geo = new THREE.BufferGeometry(), n = net.n, own = (k, a = new Float32Array(k * n)) => new THREE.BufferAttribute(a, k), pos = own(3), nrm = own(3), tag = own(4), si = new Uint32Array(4 * n), sw = new Uint8Array(4 * n);
    net.nails.forEach((e, i) => { for (let v = e.first; v < e.first + e.points; v++) { si[4 * v] = joint[i]; sw[4 * v] = 255; } });
    for (const [k, a] of [['position', pos], ['normal', nrm], ['_nail', tag], ['skinIndex', new THREE.BufferAttribute(si, 4)], ['skinWeight', new THREE.BufferAttribute(sw, 4, true)]]) { a.name = `nails ${k}`; geo.setAttribute(k, a); }
    const all = 2 ** net.nails.length - 1, st = { wish: nailWish(wish), near: 0, light: 0, long: false, hidden: 0, bits: undefined, level: [0, 0], free: 0, seed: undefined };

    const used = new Uint8Array(count), I = g0.index?.array ?? []; for (let i = 0; i < I.length; i++) used[I[i]] = 1; let lost = 0; net.nails.forEach((e, i) => { let c = 0; for (const v of e.ids) c += used[v]; if (c < 0.5 * e.ids.length) lost |= 1 << i; });
    const show = (near, light) => { const long = st.wish.length > 0.12; if (near === st.near && light === st.light && long === st.long && geo.index) return; Object.assign(st, { near, light, long }); geo.setIndex(listOf(net, near, light, long)); };
    show(all & ~lost, 0);

    const each = [...net.nails.map((e) => { const [high, seen, half] = MOONS[e.q.kind]; return new THREE.Vector4(Math.max(high, 0), seen, half, e.kind === 'finger' ? 0 : 1); }), ...net.nails.map(() => new THREE.Vector4(0, 1, 0, 0))];
    const lines = () => { const seed = (h.identity?.face?.seed ?? h.identity?.body?.seed ?? 0) | 0; if (seed === st.seed) return; st.seed = seed; net.nails.forEach((e, i) => { const r = (k) => { let x = Math.imul(seed + 1, 0x9E3779B1) ^ Math.imul(4 * i + k + 1, 0x85EBCA6B); x = Math.imul(x ^ (x >>> 15), 0xC2B2AE35); return ((x ^ (x >>> 13)) >>> 0) / 4294967296; }; each[net.nails.length + i].set((r(0) - 0.5) * 1.25 * e.q.half, 1 / (0.2 + 0.35 * r(1)), r(2) < (LINED[e.q.joint] ?? 0) ? 0.5 + 0.5 * r(3) : 0, 0); }); };
    const mesh = new THREE.SkinnedMesh(geo, plateMaterial(HS, U, lut, each)); mesh.name = 'nails'; mesh.bind(body.skeleton, body.bindMatrix); mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; body.parent.add(mesh);
    const lay = (hands = false) => { layNails(net, body.geometry.attributes.position.array, st.wish, pos.array, nrm.array, tag.array, hands === true); pos.needsUpdate = nrm.needsUpdate = tag.needsUpdate = true; geo.boundingBox = geo.boundingSphere = null; };
    const wear = () => { const { polish, toes, gloss, length } = st.wish, foot = toes === 'same' ? polish : toes, put = (c, x) => { if (paints(x)) c.value.set(x); }; put(U.nail.hands, polish); put(U.nail.toes, foot); const r = (c) => SHINE.ROUGH(gloss ?? (c == null ? SHINE.OWN : SHINE.WORN)); U.nail.wear.value.set(paints(polish) ? 1 : 0, paints(foot) ? 1 : 0, r(polish), r(foot)); st.free = FREE + MORE * length; };
    lay(); wear(); lines(); U.nail.plates.value = 1;
    const hands = ['hand_L', 'hand_R'], feet = ['foot_L', 'foot_R'], find = (l) => l.map((x) => body.skeleton.bones[names.get(x)]).filter(Boolean), H = find(hands), K = find(feet), HANDS = net.nails.reduce((m, e, i) => (e.kind === 'finger' ? m | (1 << i) : m), 0);

    const covered = (bits) => net.nails.reduce((m, e, i) => { let c = 0; if (bits) for (const v of e.ids) c += (bits[v >> 3] >> (v & 7)) & 1; return c > 0.6 * e.ids.length ? m | (1 << i) : m; }, lost);
    return {
        mesh, net, state: st, get wish() { return st.wish; }, follow: () => { lay(); lines(); },

        seen: (whole = false) => listOf(net, all & ~(whole ? lost : covered(h.clothes?.covers?.hidden ?? null)), 0, st.wish.length > 0.12).array,

        set(o) { const w = nailWish(o, st.wish), other = w.length !== st.wish.length || w.shape !== st.wish.shape; st.wish = w; if (other) lay(true); wear(); return w; },

        see(size, force, early) {
            const bits = h.clothes?.covers?.hidden ?? null; if (bits !== st.bits) { st.bits = bits; st.hidden = covered(bits); }
            const line = (i, x, to) => { const was = st.level[i], up = (k) => (was < k ? 1 + NEAR.PLAY : 1); return (st.level[i] = x > NEAR.FULL * up(2) ? 2 : x > to * up(1) ? 1 : 0); };
            const tall = h.identity?.stature_mm || 1700, a = early ? 2 : force != null ? Math.max(0, 2 - force) : line(0, size(H), Math.min(NEAR.LIGHT, Math.max(NEAR.LONG, NEAR.PIXELS * tall / (1080 * st.free)))), b = early ? 2 : force != null ? Math.max(0, 2 - force) : line(1, size(K), NEAR.LIGHT), some = all & ~st.hidden, pick = (k) => ((a === k ? HANDS : 0) | (b === k ? all & ~HANDS : 0)) & some;
            const near = pick(2), light = pick(1); if (near | light) show(near, light); return !!(near | light);
        },
    };
}
