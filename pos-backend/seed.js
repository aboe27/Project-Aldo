const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const rawData = `1	PE bawang 20x35	Rp38.600	Rp7.720	Rp43.000	Rp9.000
2	PE bawang 15x30	Rp38.600	Rp7.720	Rp43.000	Rp9.000
3	PE Bawang 12x25	Rp38.600	Rp7.720	Rp43.000	Rp9.000
4	PE Bawang 10x20	Rp38.600	Rp7.720	Rp43.000	Rp9.000
5	HD guava 250 gram/K/T	Rp46.250	Rp9.250	Rp60.000	Rp13.000
6	HD guava 500 gram/K/T	Rp90.000	Rp18.000	Rp110.000	Rp23.000
7	Minyak goreng Granco 2 liter	Rp243.000	Rp40.500	Rp255.000	Rp43.000
8	Mamayo 1 kg	Rp255.500	Rp21.292	Rp260.000	Rp24.000
9	Kapal api SP MIX+Gula 23g	Rp193.000	Rp16.083	Rp198.000	Rp17.500
10	SKM 3 sapi kaleng 490g	Rp590.450	Rp12.301	Rp620.000	Rp14.000
11	Nutri sari (semua Rasa)	Rp53.813	Rp13.453	Rp56.000	Rp14.500
12	Indocafe Coffe mix	Rp157.000	Rp15.700	Rp165.000	Rp17.000
13	Terigu segitiga Karung/25kg	Rp220.000	Rp8.800	Rp226.000	Rp10.000
14	Terigu tulip karung/25kg	Rp186.000	Rp7.440	Rp191.000	Rp9.000
15	gula merah/10kg	Rp168.000	Rp16.800	Rp175.000	Rp18.000
16	gula GMP karung 50kg	Rp856.000	Rp17.120	Rp865.000	Rp18.000
17	gelas 16 oz tulip	Rp340.000	Rp8.500	Rp350.000	Rp10.000
18	tepun beras	Rp165.000	Rp8.250	Rp170.000	Rp10.000
19	gelas 22 oval lolipop	Rp360.000	Rp18.000	Rp380.000	Rp20.000
20	gelas 22 oval tigon	Rp340.000	Rp17.000	Rp360.000	Rp19.000
21	Nutijell kecil ( buah/plan)	Rp20.000	Rp1.667	Rp23.000	Rp2.000
22	nutrijel kecil coklat	Rp29.150	Rp2.429	Rp31.000	Rp3.000
23	Puding susu (buah)	Rp287.264	Rp7.980	Rp302.000	Rp10.000
24	puding susu (coklat)	Rp295.985	Rp8.222	Rp310.000	Rp10.000
25	Top ice 	Rp37.163	Rp3.097	Rp42.000	Rp3.500
26	terigu segitiga kemasan biasa 1kg	Rp125.500	Rp10.458	Rp131.000	Rp12.000
27	terigu cakra kemasan premium 1kg	Rp143.985	Rp11.999	Rp150.000	Rp14.000
28	kertas nasi gajah merah 250L	Rp151.000	Rp30.200	Rp156.000	Rp33.000
29	coklat bubuk vanhouten 80g	Rp576.000	Rp24.000	Rp610.000	Rp28.000
30	pop ice 	Rp54.668	Rp10.934	Rp58.000	Rp12.000
31	keju procizz potongan	Rp103.125	Rp12.891	Rp110.000	Rp15.000
32	keju wincheese potongan	Rp83.750	Rp10.469	Rp93.000	Rp13.000
33	indomie kari ayam	Rp112.000	Rp2.800	Rp117.000	Rp3.500
34	indimie soto	Rp109.000	Rp2.725	Rp117.000	Rp3.500
35	mie doroku	Rp90.000	Rp10.000	Rp100.000	Rp12.000
36	Tapioka Tani 500gr	Rp185.000	Rp9.250	Rp195.000	Rp11.000
37	tissu cassie 250 	Rp320.000	Rp6.667	Rp330.000	Rp8.000
38	madurasa	Rp9.450	Rp1.181	Rp12.000	Rp2.000
39	fermipan sachet	Rp17.500	Rp4.375	Rp20.000	Rp6.000
40	Wijen 250g	Rp39.400	Rp9.850	Rp44.000	Rp13.000
41	paper cup motif sukawa	Rp190.000	Rp9.500	Rp220.000	Rp15.000
42	Tinwall Fressware 1000ml	Rp580.000	Rp29.000	Rp610.000	Rp35.000
43	kopi gooday vanilla latte	Rp165.000	Rp13.750	Rp170.000	Rp15.000
44	tinwall klir 150ml tutup sambung	Rp416.000	Rp10.400	Rp437.000	Rp14.000
45	Sendok primo 	Rp220.000	Rp7.333	Rp230.000	Rp10.000
46	dus putih 18x18	Rp41.650	Rp833	Rp55.000	Rp1.300
47	mika dus 18x18	Rp7.850	Rp157	Rp10.000	Rp200
48	dus martabak	Rp69.580	Rp696	Rp85.000	Rp900
49	dus putih 20x20	Rp51.450	Rp1.029	Rp63.000	Rp1.500
50	mika dus 20x20	Rp9.000	Rp180	Rp12.000	Rp250`;

async function seed() {
  const lines = rawData.split('\n');
  let addedCost = 0;
  for (let line of lines) {
    if (!line.trim()) continue;
    const parts = line.split('\t');
    if (parts.length < 6) continue;
    
    const name = parts[1].trim();
    const modalGrosir = parseInt(parts[2].replace(/[Rp\\.]/g, ''));
    const modalEcer = parseInt(parts[3].replace(/[Rp\\.]/g, ''));
    const jualGrosir = parseInt(parts[4].replace(/[Rp\\.]/g, ''));
    const jualEcer = parseInt(parts[5].replace(/[Rp\\.]/g, ''));
    
    // Create Grosir item
    const grosir = await prisma.product.create({
      data: {
        name: name + " (Grosir)",
        stock: 10,
        cost: modalGrosir,
        price: jualGrosir,
        unit: 'Pak/Dus'
      }
    });
    addedCost += (grosir.stock * grosir.cost);

    // Create Ecer item
    const ecer = await prisma.product.create({
      data: {
        name: name + " (Ecer)",
        stock: 50,
        cost: modalEcer,
        price: jualEcer,
        unit: 'Pcs'
      }
    });
    addedCost += (ecer.stock * ecer.cost);
  }

  // Update finance
  let finance = await prisma.finance.findFirst();
  if (!finance) finance = await prisma.finance.create({ data: { income: 0, expense: 0 } });
  await prisma.finance.update({
    where: { id: finance.id },
    data: { expense: finance.expense + addedCost }
  });

  console.log('Seeded 50 products (100 variants successfully)!');
}

seed().catch(console.error).finally(() => prisma.$disconnect());
