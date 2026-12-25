import { Car, Engine } from '../models/index.js';

/**
 * Curated, evidence-backed engineering lineage & shared-platform edges
 * between verified ChassisCode records. Never guessed from visual similarity.
 */
const VERIFIED_ENGINEERING_EDGES = [
  {
    from: 'nissan-skyline-gt-r-bnr32',
    to: 'nissan-skyline-r34',
    type: 'lineage_next',
    label: 'GT-R Lineage',
    evidence: 'Third-generation (BNR32) to fifth-generation (BNR34) RB26DETT Skyline GT-R lineage.',
  },
  {
    from: 'bmw-m3-e30',
    to: 'bmw-3-series-e46',
    type: 'lineage_next',
    label: '3 Series / M3 Lineage',
    evidence: 'BMW E30 M3 to E46 M3 (S14B23 → S54B32) generation progression.',
  },
  {
    from: 'bmw-3-series-e46',
    to: 'bmw-m3-g80',
    type: 'lineage_next',
    label: '3 Series / M3 Lineage',
    evidence: 'BMW E46 M3 to G80 M3 (S54B32 → S58B30T0) generation progression.',
  },
  {
    from: 'porsche-356-356b',
    to: 'porsche-911-turbo-993',
    type: 'lineage_next',
    label: 'Rear-Engine Lineage',
    evidence: 'Porsche 356 air-cooled predecessor to the final air-cooled 911 (Type 993).',
  },
  {
    from: 'porsche-911-turbo-993',
    to: 'porsche-911-992',
    type: 'lineage_next',
    label: '911 Lineage',
    evidence: 'Porsche 911 evolution from Type 993 (final air-cooled) to Type 992.',
  },
  {
    from: 'chevrolet-corvette-sting-ray-c2',
    to: 'chevrolet-corvette-stingray-c8',
    type: 'lineage_next',
    label: 'Corvette Lineage',
    evidence: 'Chevrolet Corvette Sting Ray (C2) to mid-engine Stingray (C8).',
  },
  {
    from: 'ford-mustang-1st-gen',
    to: 'ford-mustang-gt-s650',
    type: 'lineage_next',
    label: 'Mustang Lineage',
    evidence: 'First-generation Mustang (1964½–1973) to seventh-generation S650 Mustang GT.',
  },
  {
    from: 'toyota-sprinter-trueno-ae86',
    to: 'toyota-corolla-e210',
    type: 'lineage_next',
    label: 'Corolla Lineage',
    evidence: 'Fifth-generation E80/AE86 Corolla family to twelfth-generation E210 Corolla.',
  },
  {
    from: 'honda-civic-fe2',
    to: 'honda-civic-type-r-fl5',
    type: 'shared_platform',
    label: '11th-Gen Civic Platform',
    evidence: '11th-generation Civic Sedan (FE2) and Civic Type R Hatchback (FL5) share the Honda Architecture platform.',
  },
  {
    from: 'hyundai-ioniq-5-ne',
    to: 'kia-ev6-cv',
    type: 'shared_platform',
    label: 'Hyundai-Kia E-GMP 800V',
    evidence: 'Both vehicles are built on Hyundai Motor Group’s dedicated 800V E-GMP battery-electric platform.',
  },
  {
    from: 'toyota-land-cruiser-250-j250',
    to: 'toyota-land-cruiser-j300',
    type: 'shared_platform',
    label: 'Toyota TNGA-F Platform',
    evidence: 'Land Cruiser 250 (J250) and Land Cruiser 300 (J300) share the TNGA-F body-on-frame chassis with identical 2,850 mm wheelbase.',
  },
];

export async function getFamilyTree(req, res, next) {
  try {
    const makeFilter = req.validated?.query?.make?.trim() || '';

    const allVerifiedCars = await Car.find({ level: 'verified' })
      .sort({ make: 1, 'years.start': 1, model: 1 })
      .lean();

    const makes = Array.from(new Set(allVerifiedCars.map((c) => c.make))).sort((a, b) =>
      a.localeCompare(b)
    );

    const cars = makeFilter
      ? allVerifiedCars.filter((c) => c.make.toLowerCase() === makeFilter.toLowerCase())
      : allVerifiedCars;

    const engineCodes = Array.from(new Set(cars.map((c) => c.engineCode).filter(Boolean)));
    const engines = engineCodes.length
      ? await Engine.find({ code: { $in: engineCodes } }).lean()
      : [];

    const engineByCode = new Map(engines.map((e) => [e.code, e]));
    const carSlugSet = new Set(cars.map((c) => c.slug));

    const nodes = [];
    const edges = [];

    for (const car of cars) {
      nodes.push({
        id: `car:${car.slug}`,
        nodeType: 'vehicle',
        slug: car.slug,
        label: `${car.make} ${car.model}`,
        sublabel: car.primaryChassisCode || car.generation,
        make: car.make,
        generation: car.generation,
        primaryChassisCode: car.primaryChassisCode,
        bodyType: car.bodyType,
        powertrainType: car.powertrainType,
        years: car.years,
        path: `/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`,
        photoUrl: car.photos?.[0]?.url || null,
      });

      if (car.engineCode && engineByCode.has(car.engineCode)) {
        const eng = engineByCode.get(car.engineCode);
        edges.push({
          id: `edge:car:${car.slug}->eng:${eng.normalizedCode}`,
          source: `car:${car.slug}`,
          target: `engine:${eng.normalizedCode}`,
          type: 'uses_engine',
          label: 'Powered by',
          evidence: `Verified engine link: ${car.make} ${car.model} (${car.generation}) uses ${eng.code}.`,
        });
      }
    }

    for (const eng of engines) {
      const linkedCount = cars.filter((c) => c.engineCode === eng.code).length;
      nodes.push({
        id: `engine:${eng.normalizedCode}`,
        nodeType: 'engine',
        code: eng.code,
        normalizedCode: eng.normalizedCode,
        label: eng.code,
        sublabel: eng.configuration,
        make: eng.maker,
        displacementCc: eng.displacementCc?.value ?? null,
        linkedVehicleCount: linkedCount,
        path: `/engines/${eng.normalizedCode}`,
      });
    }

    for (const rel of VERIFIED_ENGINEERING_EDGES) {
      if (carSlugSet.has(rel.from) && carSlugSet.has(rel.to)) {
        edges.push({
          id: `edge:${rel.type}:${rel.from}->${rel.to}`,
          source: `car:${rel.from}`,
          target: `car:${rel.to}`,
          type: rel.type,
          label: rel.label,
          evidence: rel.evidence,
        });
      }
    }

    // Build focused clusters: lineages, shared platforms, and shared engines
    const sharedEngineClusters = engines
      .map((eng) => {
        const linkedCars = cars.filter((c) => c.engineCode === eng.code);
        return {
          engineCode: eng.code,
          engineName: eng.name,
          enginePath: `/engines/${eng.normalizedCode}`,
          vehicles: linkedCars.map((c) => ({
            slug: c.slug,
            label: `${c.make} ${c.model}`,
            code: c.primaryChassisCode || c.generation,
            years: c.years,
            path: `/cars/${c.makeSlug}/${c.modelSlug}/${c.generationSlug}`,
          })),
        };
      })
      .filter((cluster) => cluster.vehicles.length >= 2);

    res.status(200).json({
      summary: {
        vehicleCount: cars.length,
        engineCount: engines.length,
        edgeCount: edges.length,
        sharedEngineCount: sharedEngineClusters.length,
      },
      makes,
      nodes,
      edges,
      sharedEngineClusters,
    });
  } catch (err) {
    next(err);
  }
}
