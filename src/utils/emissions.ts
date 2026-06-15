import { CalculatorInput, EmissionBreakdown } from '../types';

export function evaluateEmissions(input: CalculatorInput): EmissionBreakdown {
  const carKmsYear = (input.carUsage || 0) * 52;
  let carFactor = 0.18;
  if (input.carFuelType === 'diesel') carFactor = 0.20;
  if (input.carFuelType === 'hybrid') carFactor = 0.09;
  if (input.carFuelType === 'electric') carFactor = 0.04;
  const transportCar = (carKmsYear * carFactor) / 1000;

  const transportPublic = (((input.publicTransport || 0) * 52 * 25) * 0.04) / 1000;
  const transportFlights = (((input.flightsShort || 0) * 180) + ((input.flightsLong || 0) * 900)) / 1000;
  const transportationTotal = transportCar + transportPublic + transportFlights;

  const yearlyElectricity = (input.electricityUsage || 0) * 12;
  const gridFactor = input.renewableEnergy ? 0.04 : 0.42;
  let applianceMultiplier = 1.0;
  if (input.applianceRating === 'A+++') applianceMultiplier = 0.75;
  if (input.applianceRating === 'B') applianceMultiplier = 1.1;
  if (input.applianceRating === 'C') applianceMultiplier = 1.25;
  if (input.applianceRating === 'D') applianceMultiplier = 1.4;

  const homeElectricity = (yearlyElectricity * gridFactor * applianceMultiplier) / 1000;
  const acYearlyKwh = (input.acUsage || 0) * 1.2 * 365;
  const homeAc = (acYearlyKwh * gridFactor) / 1000;
  const homeWater = ((input.waterConsumption || 0) * 365 * 0.0003) / 1000;
  const homeEnergyTotal = homeElectricity + homeAc + homeWater;

  let foodBase = 2.0;
  if (input.dietType === 'vegan') foodBase = 0.7;
  if (input.dietType === 'vegetarian') foodBase = 1.1;
  if (input.dietType === 'pescatarian') foodBase = 1.4;
  if (input.dietType === 'meat-heavy') foodBase = 3.2;

  let foodScale = 1.0;
  if (input.dairyConsumption === 'high') foodScale += 0.15;
  if (input.dairyConsumption === 'low') foodScale -= 0.05;
  if (input.dairyConsumption === 'none') foodScale -= 0.10;

  if (input.foodWaste === 'high') foodScale += 0.20;
  if (input.foodWaste === 'low') foodScale -= 0.05;
  if (input.foodWaste === 'none') foodScale -= 0.10;

  if (input.packagedFood === 'always') foodScale += 0.15;
  if (input.packagedFood === 'rarely') foodScale -= 0.05;
  if (input.packagedFood === 'never') foodScale -= 0.10;

  const foodTotal = foodBase * foodScale;

  const shoppingOnline = ((input.onlineShopping || 0) * 12 * 2.5) / 1000;
  const shoppingClothes = ((input.clothingPurchases || 0) * 12 * 16.0) / 1000;
  const shoppingElectronics = ((input.electronicDevices || 0) * 85.0) / 1000;
  
  let plasticFactor = 100;
  if (input.plasticUsage === 'minimal') plasticFactor = 15;
  if (input.plasticUsage === 'excessive') plasticFactor = 280;
  const lifestyleTotal = shoppingOnline + shoppingClothes + shoppingElectronics + (plasticFactor / 1000);

  let wasteBase = (input.garbageBags || 0) * 52 * 4.2;
  if (input.recyclingHabits === 'always') wasteBase *= 0.7;
  if (input.recyclingHabits === 'sometimes') wasteBase *= 0.9;
  if (input.composting) wasteBase *= 0.8;
  const wasteTotal = wasteBase / 1000;

  const total = transportationTotal + homeEnergyTotal + foodTotal + lifestyleTotal + wasteTotal;

  return {
    transportation: Number(transportationTotal.toFixed(2)),
    homeEnergy: Number(homeEnergyTotal.toFixed(2)),
    food: Number(foodTotal.toFixed(2)),
    lifestyle: Number(lifestyleTotal.toFixed(2)),
    waste: Number(wasteTotal.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
}
