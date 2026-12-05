const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function upsertRoute(originId, destinationId, price) {
  return prisma.route.upsert({
    where: { originId_destinationId: { originId, destinationId } },
    update: { price },
    create: { originId, destinationId, price },
  });
}

async function upsertSchedule(routeId, dayOfWeek, time, busType) {
  return prisma.schedule.upsert({
    where: {
      routeId_dayOfWeek_time_busType: { routeId, dayOfWeek, time, busType },
    },
    update: {},
    create: { routeId, dayOfWeek, time, busType },
  });
}

async function main() {
  console.log("Seeding database...");

  const cubao = await prisma.terminal.upsert({
    where: { name: "Cubao, Quezon City" },
    update: { city: "Araneta City Bus Port, Metro Manila" },
    create: { name: "Cubao, Quezon City", city: "Araneta City Bus Port, Metro Manila" },
  });

  const pitx = await prisma.terminal.upsert({
    where: { name: "Parañaque (PITX)" },
    update: { city: "Parañaque Integrated Terminal Exchange, Metro Manila" },
    create: { name: "Parañaque (PITX)", city: "Parañaque Integrated Terminal Exchange, Metro Manila" },
  });

  const pasay = await prisma.terminal.upsert({
    where: { name: "Pasay (Buendia / Taft)" },
    update: { city: "DLTB / Jac Liner Terminal, Metro Manila" },
    create: { name: "Pasay (Buendia / Taft)", city: "DLTB / Jac Liner Terminal, Metro Manila" },
  });

  const baguio = await prisma.terminal.upsert({
    where: { name: "Baguio City" },
    update: { city: "Gov. Pack Road Terminal, Benguet" },
    create: { name: "Baguio City", city: "Gov. Pack Road Terminal, Benguet" },
  });

  const batangas = await prisma.terminal.upsert({
    where: { name: "Batangas City" },
    update: { city: "Batangas City Grand Terminal, Batangas" },
    create: { name: "Batangas City", city: "Batangas City Grand Terminal, Batangas" },
  });

  const legazpi = await prisma.terminal.upsert({
    where: { name: "Legazpi City" },
    update: { city: "Legazpi Grand Central Terminal, Albay" },
    create: { name: "Legazpi City", city: "Legazpi Grand Central Terminal, Albay" },
  });

  const extraTerminals = [
    ["Sampaloc, Manila", "Florida / Dangwa Terminal, Metro Manila"],
    ["Sagada / Banaue", "Banaue Town Terminal, Ifugao"],
    ["Vigan City", "Partas Vigan Terminal, Ilocos Sur"],
    ["Laoag City", "Laoag Central Terminal, Ilocos Norte"],
    ["Tuguegarao City", "Victory Liner / Florida Terminal, Cagayan"],
    ["San Fernando, La Union", "Partas / Sebron Stop, La Union"],
    ["Clark / Dau", "Dau Bus Terminal, Pampanga"],
    ["Olongapo / Subic Bay", "Victory Liner Olongapo Terminal, Zambales"],
    ["Baler", "Genesis Baler Terminal, Aurora"],
    ["Calamba / Turbina", "Turbina Bus Terminal, Laguna"],
    ["Lucena City", "Lucena Grand Central Terminal, Quezon"],
    ["Naga City", "Bicol Central Station, Camarines Sur"],
  ];

  for (const [name, city] of extraTerminals) {
    await prisma.terminal.upsert({
      where: { name },
      update: { city },
      create: { name, city },
    });
  }

  const routes = [
    await upsertRoute(cubao.id, baguio.id, 650),
    await upsertRoute(baguio.id, cubao.id, 650),
    await upsertRoute(pitx.id, legazpi.id, 1200),
    await upsertRoute(legazpi.id, pitx.id, 1200),
    await upsertRoute(pasay.id, batangas.id, 280),
    await upsertRoute(batangas.id, pasay.id, 280),
  ];

  const departures = [
    { time: "08:00", busType: "DELUXE" },
    { time: "13:00", busType: "REGULAR" },
    { time: "21:00", busType: "DELUXE" },
  ];

  for (const route of routes) {
    for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
      for (const departure of departures) {
        await upsertSchedule(route.id, dayOfWeek, departure.time, departure.busType);
      }
    }
  }

  const password = await bcrypt.hash("adminpassword", 12);
  await prisma.user.upsert({
    where: { username: "admin" },
    update: { password, role: "ADMIN", email: "admin@voyage.local" },
    create: {
      username: "admin",
      email: "admin@voyage.local",
      password,
      role: "ADMIN",
    },
  });

  console.log("Database seeded!");
  console.log("Admin login: admin / adminpassword");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
