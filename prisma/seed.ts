import { PrismaClient, Role, Classification, Priority, WorkOrderStatus, PMScheduleStatus, PMFrequency } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing existing database tables...');
  
  // Clear tables in dependency order
  await prisma.pMSchedule.deleteMany();
  await prisma.pMTemplate.deleteMany();
  await prisma.workOrderUpdate.deleteMany();
  await prisma.workOrder.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding user profiles...');
  const passwordHash = await bcrypt.hash('password123', 10);

  // Users
  const admin = await prisma.user.create({
    data: {
      name: 'Admin Supervisor',
      email: 'admin@maintenanceos.com',
      passwordHash,
      role: Role.ADMIN,
      department: 'Maintenance',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    },
  });

  const tech1 = await prisma.user.create({
    data: {
      name: 'Ahmad Elektrik',
      email: 'tech1@maintenanceos.com',
      passwordHash,
      role: Role.TECHNICIAN,
      department: 'Electrical Maintenance',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
  });

  const tech2 = await prisma.user.create({
    data: {
      name: 'Budi Mekanik',
      email: 'tech2@maintenanceos.com',
      passwordHash,
      role: Role.TECHNICIAN,
      department: 'Mechanical Maintenance',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    },
  });

  const tech3 = await prisma.user.create({
    data: {
      name: 'Candra General',
      email: 'tech3@maintenanceos.com',
      passwordHash,
      role: Role.TECHNICIAN,
      department: 'Utility & General',
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    },
  });

  const operator1 = await prisma.user.create({
    data: {
      name: 'Dedi Operator',
      email: 'operator1@maintenanceos.com',
      passwordHash,
      role: Role.USER,
      department: 'Production Line A',
      avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    },
  });

  const operator2 = await prisma.user.create({
    data: {
      name: 'Eko Operator',
      email: 'operator2@maintenanceos.com',
      passwordHash,
      role: Role.USER,
      department: 'Production Line B',
      avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
    },
  });

  console.log('Seeding work orders...');
  // Completed & Closed Work Orders (Past Month: May 2026)
  await prisma.workOrder.create({
    data: {
      woNumber: 'WO-202605-0001',
      title: 'Kerusakan Motor Blower Line A',
      description: 'Motor blower hisap udara di Line A bergetar sangat keras dan berbunyi bising. Produksi terganggu.',
      location: 'Area Produksi Line A - Blower B1',
      classification: Classification.ELECTRIC,
      priority: Priority.HIGH,
      status: WorkOrderStatus.CLOSED,
      requestedById: operator1.id,
      assignedTo: [tech1.id],
      adminNotes: 'Segera lakukan pengecekan arus motor dan kekencangan baut dudukan motor blower.',
      estimatedDuration: 150,
      actualDuration: 120,
      startedAt: new Date('2026-05-10T08:00:00Z'),
      completedAt: new Date('2026-05-10T10:00:00Z'),
      closedAt: new Date('2026-05-10T11:00:00Z'),
      rating: 5,
      createdAt: new Date('2026-05-10T07:15:00Z'),
      updates: {
        createMany: {
          data: [
            { userId: operator1.id, action: 'STATUS_CHANGED', oldStatus: null, newStatus: 'SUBMITTED', note: 'Kerusakan dilaporkan oleh operator.' },
            { userId: admin.id, action: 'STATUS_CHANGED', oldStatus: 'SUBMITTED', newStatus: 'ASSIGNED', note: 'Ditugaskan ke Ahmad Elektrik. Tolong cek kelistrikan.' },
            { userId: tech1.id, action: 'STATUS_CHANGED', oldStatus: 'ASSIGNED', newStatus: 'IN_PROGRESS', note: 'Mulai pengerjaan. Mengukur bearing dan getaran.' },
            { userId: tech1.id, action: 'STATUS_CHANGED', oldStatus: 'IN_PROGRESS', newStatus: 'COMPLETED', note: 'Selesai diganti bearing motor blower tipe 6204. Suara kembali halus.' },
            { userId: admin.id, action: 'STATUS_CHANGED', oldStatus: 'COMPLETED', newStatus: 'CLOSED', note: 'Verifikasi selesai. Pekerjaan rapi.' }
          ]
        }
      }
    },
  });

  await prisma.workOrder.create({
    data: {
      woNumber: 'WO-202605-0002',
      title: 'Pipa Oli Bocor Line B',
      description: 'Ditemukan rembesan oli di lantai bawah pipa hidrolik main press Line B. Kuatir slip hazard.',
      location: 'Area Press Mesin Utama Line B',
      classification: Classification.MECHANIC,
      priority: Priority.MEDIUM,
      status: WorkOrderStatus.COMPLETED,
      requestedById: operator2.id,
      assignedTo: [tech2.id],
      adminNotes: 'Ganti seal pipa jika perlu. Pastikan area dibersihkan setelah perbaikan selesai.',
      estimatedDuration: 120,
      actualDuration: 150,
      startedAt: new Date('2026-05-12T13:00:00Z'),
      completedAt: new Date('2026-05-12T15:30:00Z'),
      createdAt: new Date('2026-05-12T12:00:00Z'),
      updates: {
        createMany: {
          data: [
            { userId: operator2.id, action: 'STATUS_CHANGED', oldStatus: null, newStatus: 'SUBMITTED', note: 'Dilaporkan rembesan oli.' },
            { userId: admin.id, action: 'STATUS_CHANGED', oldStatus: 'SUBMITTED', newStatus: 'ASSIGNED', note: 'Ditugaskan ke Budi Mekanik.' },
            { userId: tech2.id, action: 'STATUS_CHANGED', oldStatus: 'ASSIGNED', newStatus: 'IN_PROGRESS', note: 'Mulai pembongkaran sambungan flange pipa hidrolik.' },
            { userId: tech2.id, action: 'STATUS_CHANGED', oldStatus: 'IN_PROGRESS', newStatus: 'COMPLETED', note: 'Selesai dipasang seal gasket baru dan dibaut kencang. Kebocoran nihil.' }
          ]
        }
      }
    },
  });

  // Current Month Work Orders (June 2026)
  const woInProgress = await prisma.workOrder.create({
    data: {
      woNumber: 'WO-202606-0001',
      title: 'Panel Listrik Overheat',
      description: 'Suhu ruangan panel utama naik dan tercium bau sangit seperti kabel terbakar.',
      location: 'Ruang Panel Utama (Power House)',
      classification: Classification.ELECTRIC,
      priority: Priority.CRITICAL,
      status: WorkOrderStatus.IN_PROGRESS,
      requestedById: operator1.id,
      assignedTo: [tech1.id],
      adminNotes: 'Prioritas tertinggi! Matikan breaker jika membahayakan keselamatan. Periksa suhu MCB dengan thermal scan.',
      estimatedDuration: 60,
      startedAt: new Date('2026-06-12T10:00:00Z'),
      createdAt: new Date('2026-06-12T09:45:00Z'),
      updates: {
        createMany: {
          data: [
            { userId: operator1.id, action: 'STATUS_CHANGED', oldStatus: null, newStatus: 'SUBMITTED', note: 'Bau terbakar dari ruang panel.' },
            { userId: admin.id, action: 'STATUS_CHANGED', oldStatus: 'SUBMITTED', newStatus: 'ASSIGNED', note: 'Segera meluncur Ahmad!' },
            { userId: tech1.id, action: 'STATUS_CHANGED', oldStatus: 'ASSIGNED', newStatus: 'IN_PROGRESS', note: 'Mulai memeriksa dengan thermal camera. Ditemukan kabel kendor di terminal MCB 100A.' }
          ]
        }
      }
    },
  });

  await prisma.workOrder.create({
    data: {
      woNumber: 'WO-202606-0002',
      title: 'Rantai Conveyor Aus',
      description: 'Rantai penarik pada conveyor pembawa material sering melompat dari sproket.',
      location: 'Conveyor 3 - Gudang Bahan Baku',
      classification: Classification.MECHANIC,
      priority: Priority.HIGH,
      status: WorkOrderStatus.ASSIGNED,
      requestedById: operator2.id,
      assignedTo: [tech2.id],
      adminNotes: 'Periksa kelurusan sproket dan ketegangan rantai. Ganti unit rantai jika sudah melebihi toleransi regang.',
      createdAt: new Date('2026-06-12T11:00:00Z'),
      updates: {
        createMany: {
          data: [
            { userId: operator2.id, action: 'STATUS_CHANGED', oldStatus: null, newStatus: 'SUBMITTED', note: 'Rantai sering los / melompat.' },
            { userId: admin.id, action: 'STATUS_CHANGED', oldStatus: 'SUBMITTED', newStatus: 'ASSIGNED', note: 'Ditugaskan ke Budi Mekanik.' }
          ]
        }
      }
    },
  });

  await prisma.workOrder.create({
    data: {
      woNumber: 'WO-202606-0003',
      title: 'Lampu Penerangan Gudang Mati',
      description: 'Sebanyak 3 titik lampu LED di area racking blok C mati, menyulitkan operator forklift mengambil barang.',
      location: 'Gudang Finished Goods - Racking Blok C',
      classification: Classification.OTHER,
      priority: Priority.LOW,
      status: WorkOrderStatus.SUBMITTED,
      requestedById: operator1.id,
      createdAt: new Date('2026-06-12T13:30:00Z'),
      updates: {
        createMany: {
          data: [
            { userId: operator1.id, action: 'STATUS_CHANGED', oldStatus: null, newStatus: 'SUBMITTED', note: 'Lampu blok C padam.' }
          ]
        }
      }
    },
  });

  await prisma.workOrder.create({
    data: {
      woNumber: 'WO-202606-0004',
      title: 'Sensor Proximity Rusak',
      description: 'Sensor sensor limit switch/proximity pneumatik silinder penolak produk cacat tidak menyala.',
      location: 'Mesin Packing Line A',
      classification: Classification.ELECTRIC,
      priority: Priority.HIGH,
      status: WorkOrderStatus.ON_HOLD,
      requestedById: operator1.id,
      assignedTo: [tech1.id, tech3.id],
      adminNotes: 'Pending spare part sensor Autonics PR12-4DN.',
      estimatedDuration: 45,
      startedAt: new Date('2026-06-12T08:00:00Z'),
      createdAt: new Date('2026-06-12T07:30:00Z'),
      updates: {
        createMany: {
          data: [
            { userId: operator1.id, action: 'STATUS_CHANGED', oldStatus: null, newStatus: 'SUBMITTED', note: 'Piston rejector tidak merespon.' },
            { userId: admin.id, action: 'STATUS_CHANGED', oldStatus: 'SUBMITTED', newStatus: 'ASSIGNED', note: 'Ditugaskan ke Ahmad dan Candra.' },
            { userId: tech1.id, action: 'STATUS_CHANGED', oldStatus: 'ASSIGNED', newStatus: 'IN_PROGRESS', note: 'Mulai cek wiring. Wiring aman, fisik sensor pecah tertabrak box.' },
            { userId: tech1.id, action: 'STATUS_CHANGED', oldStatus: 'IN_PROGRESS', newStatus: 'ON_HOLD', note: 'On Hold: Stok sensor PR12-4DN di gudang spare part kosong. Pengajuan pembelian urgent.' }
          ]
        }
      }
    },
  });

  console.log('Seeding PM Templates...');
  // PM Templates
  const pmTemplate1 = await prisma.pMTemplate.create({
    data: {
      name: 'Inspeksi Panel Listrik Utama',
      equipmentName: 'Panel LVMDP Power House',
      description: 'Pemeliharaan bulanan ruang panel distribusi utama untuk meminimalkan thermal hazard.',
      classification: Classification.ELECTRIC,
      frequency: PMFrequency.MONTHLY,
      estimatedDuration: 90,
      defaultTechnicianId: tech1.id,
      createdById: admin.id,
      checklistItems: [
        { id: '1', label: 'Matikan AC panel & periksa filter exhaust fan', required: true },
        { id: '2', label: 'Ukur suhu koneksi kabel utama dengan Thermal Imager', required: true },
        { id: '3', label: 'Kencangkan baut terminal incoming breaker', required: true },
        { id: '4', label: 'Bersihkan bagian dalam panel dari debu (vacuum blower)', required: true },
        { id: '5', label: 'Cek lampu indikator phase R-S-T', required: false }
      ],
    },
  });

  const pmTemplate2 = await prisma.pMTemplate.create({
    data: {
      name: 'Pelumasan Bearing Conveyor A1',
      equipmentName: 'Conveyor C-A1 Produksi',
      description: 'Greasing berkala bearing penopang belt conveyor utama.',
      classification: Classification.MECHANIC,
      frequency: PMFrequency.WEEKLY,
      estimatedDuration: 45,
      defaultTechnicianId: tech2.id,
      createdById: admin.id,
      checklistItems: [
        { id: '1', label: 'Bersihkan sisa grease lama yang menggumpal', required: true },
        { id: '2', label: 'Pompa grease baru NLGI 2 sebanyak 3-4 kali pompa', required: true },
        { id: '3', label: 'Periksa keretakan belt karet conveyor', required: true },
        { id: '4', label: 'Tes putaran roller (pastikan tidak macet)', required: false }
      ],
    },
  });

  console.log('Seeding PM Schedules...');
  // Past completed PM Schedule
  await prisma.pMSchedule.create({
    data: {
      templateId: pmTemplate1.id,
      scheduledDate: new Date('2026-05-15T00:00:00Z'),
      assignedToId: tech1.id,
      status: PMScheduleStatus.COMPLETED,
      checklistData: [
        { id: '1', label: 'Matikan AC panel & periksa filter exhaust fan', checked: true, note: 'Filter kotor telah dibersihkan.' },
        { id: '2', label: 'Ukur suhu koneksi kabel utama dengan Thermal Imager', checked: true, note: 'Suhu normal, rata-rata 36C.' },
        { id: '3', label: 'Kencangkan baut terminal incoming breaker', checked: true },
        { id: '4', label: 'Bersihkan bagian dalam panel dari debu (vacuum blower)', checked: true },
        { id: '5', label: 'Cek lampu indikator phase R-S-T', checked: true }
      ],
      technicianNotes: 'Maintenance rutin aman. AC fan lancar.',
      completedAt: new Date('2026-05-15T10:30:00Z'),
    },
  });

  // Upcoming PM Schedule (H-3 generated, scheduled for today/tomorrow)
  await prisma.pMSchedule.create({
    data: {
      templateId: pmTemplate2.id,
      scheduledDate: new Date('2026-06-13T00:00:00Z'),
      assignedToId: tech2.id,
      status: PMScheduleStatus.PENDING,
      checklistData: [
        { id: '1', label: 'Bersihkan sisa grease lama yang menggumpal', checked: false },
        { id: '2', label: 'Pompa grease baru NLGI 2 sebanyak 3-4 kali pompa', checked: false },
        { id: '3', label: 'Periksa keretakan belt karet conveyor', checked: false },
        { id: '4', label: 'Tes putaran roller (pastikan tidak macet)', checked: false }
      ],
    },
  });

  console.log('Database seeding successfully completed!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
