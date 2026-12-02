// prisma/seed.js — seeds categories, 1 admin, 2 demo students
// Run with: npm run db:seed
// Passwords below are DEMO ONLY — real users set their own via registration

const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcrypt')

const prisma = new PrismaClient()

const SALT_ROUNDS = 10

const categories = [
  { name: 'Books',       slug: 'books',       icon: '📚' },
  { name: 'Electronics', slug: 'electronics', icon: '💻' },
  { name: 'Tutoring',    slug: 'tutoring',    icon: '🎓' },
  { name: 'Instruments', slug: 'instruments', icon: '🎸' },
  { name: 'Clothing',    slug: 'clothing',    icon: '👕' },
  { name: 'Sports',      slug: 'sports',      icon: '⚽' },
  { name: 'Stationery',  slug: 'stationery',  icon: '✏️' },
  { name: 'Furniture',   slug: 'furniture',   icon: '🪑' },
  { name: 'Lab Tools',   slug: 'lab-tools',   icon: '🔬' },
  { name: 'Others',      slug: 'others',      icon: '📦' },
]

async function main() {
  console.log('🌱  Seeding database...')

  // ── Categories ────────────────────────────────────────────────────
  for (const cat of categories) {
    await prisma.category.upsert({
      where:  { slug: cat.slug },
      update: {},
      create: cat,
    })
  }
  console.log(`✅  ${categories.length} categories seeded`)

  // ── Admin user ────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@1234', SALT_ROUNDS)
  const admin = await prisma.user.upsert({
    where:  { email: 'admin@campussphere.dev' },
    update: {},
    create: {
      email:    'admin@campussphere.dev',
      password: adminHash,
      role:     'ADMIN',
      profile:  {
        create: {
          name:       'Campus Admin',
          department: 'Administration',
        },
      },
    },
  })
  console.log(`✅  Admin seeded: ${admin.email}`)

  // ── Demo students ─────────────────────────────────────────────────
  const student1Hash = await bcrypt.hash('Student@1234', SALT_ROUNDS)
  const student1 = await prisma.user.upsert({
    where:  { email: 'alice@campussphere.dev' },
    update: {},
    create: {
      email:    'alice@campussphere.dev',
      password: student1Hash,
      role:     'STUDENT',
      profile:  {
        create: {
          name:       'Alice Demo',
          department: 'Computer Science',
          year:       3,
          bio:        'Demo student account for testing.',
          skills:     ['Python', 'React', 'DSA'],
        },
      },
    },
  })

  const student2Hash = await bcrypt.hash('Student@1234', SALT_ROUNDS)
  const student2 = await prisma.user.upsert({
    where:  { email: 'bob@campussphere.dev' },
    update: {},
    create: {
      email:    'bob@campussphere.dev',
      password: student2Hash,
      role:     'STUDENT',
      profile:  {
        create: {
          name:       'Bob Demo',
          department: 'Mechanical Engineering',
          year:       2,
          bio:        'Demo student account for testing.',
          skills:     ['CAD', 'MATLAB'],
        },
      },
    },
  })
  console.log(`✅  Demo students seeded: ${student1.email}, ${student2.email}`)

  // ── Sample services with availability slots ────────────────────────
  const tutoringCat = await prisma.category.findUnique({ where: { slug: 'tutoring' } })

  const sampleServices = [
    {
      title:       'Python & DSA Tutoring',
      description: 'One-on-one sessions on Python fundamentals and Data Structures. Beginner friendly.',
      isFree:      false,
      price:       150,
      providerId:  student1.id,
      categoryId:  tutoringCat.id,
    },
    {
      title:       'Resume Review & Career Prep',
      description: 'Get your resume reviewed. I have interned at top firms and can give real feedback.',
      isFree:      true,
      price:       0,
      providerId:  student1.id,
      categoryId:  tutoringCat.id,
    },
    {
      title:       'Guitar Lessons for Beginners',
      description: 'Weekly 45-min acoustic guitar lessons. All skill levels welcome.',
      isFree:      false,
      price:       200,
      providerId:  student2.id,
      categoryId:  (await prisma.category.findUnique({ where: { slug: 'instruments' } })).id,
    },
    {
      title:       'MATLAB Help for Mech Students',
      description: 'Solving MATLAB assignments, simulations and project help for Mech Engg students.',
      isFree:      false,
      price:       100,
      providerId:  student2.id,
      categoryId:  tutoringCat.id,
    },
    {
      title:       'Exam Preparation — Maths',
      description: 'Group or solo sessions for Engineering Maths (Sem 1-4). Notes provided.',
      isFree:      false,
      price:       80,
      providerId:  student1.id,
      categoryId:  tutoringCat.id,
    },
  ]

  for (const svc of sampleServices) {
    const existing = await prisma.service.findFirst({ where: { title: svc.title } })
    if (!existing) {
      // Create service with 3 upcoming slots
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const dayAfter = new Date()
      dayAfter.setDate(dayAfter.getDate() + 2)
      const thirdDay = new Date()
      thirdDay.setDate(thirdDay.getDate() + 3)

      await prisma.service.create({
        data: {
          ...svc,
          availabilitySlots: {
            create: [
              { date: tomorrow,  startTime: '10:00', endTime: '11:00' },
              { date: dayAfter,  startTime: '14:00', endTime: '15:00' },
              { date: thirdDay,  startTime: '16:00', endTime: '17:00' },
            ],
          },
        },
      })
    }
  }
  console.log(`✅  ${sampleServices.length} sample services seeded`)

  // ── Sample marketplace listings ───────────────────────────────────
  const booksCat = await prisma.category.findUnique({ where: { slug: 'books' } })
  const electronicsCat = await prisma.category.findUnique({ where: { slug: 'electronics' } })
  const labCat = await prisma.category.findUnique({ where: { slug: 'lab-tools' } })

  const sampleListings = [
    {
      title:       'Introduction to Algorithms (CLRS 4th Ed)',
      description: 'Clean hardcover copy, minimal pencil highlights in chapters 1-3. Essential for DSA courses.',
      price:       450,
      condition:   'LIKE_NEW',
      sellerId:    student1.id,
      categoryId:  booksCat.id,
      interestCount: 8,
    },
    {
      title:       'Casio fx-991EX ClassWiz Scientific Calculator',
      description: 'Works perfectly, solar + battery, allowed in all university semester exams.',
      price:       650,
      condition:   'GOOD',
      sellerId:    student2.id,
      categoryId:  electronicsCat.id,
      interestCount: 12,
    },
    {
      title:       'Engineering Drawing Kit & Mini Drafter',
      description: 'Complete mechanical drawing kit with compass, scales, and carry tube.',
      price:       300,
      condition:   'GOOD',
      sellerId:    student2.id,
      categoryId:  labCat.id,
      interestCount: 5,
    },
    {
      title:       'Logitech Wireless Mouse & USB-C Hub',
      description: 'Barely used M330 silent mouse bundled with 4-in-1 USB-C adapter.',
      price:       900,
      condition:   'LIKE_NEW',
      sellerId:    student1.id,
      categoryId:  electronicsCat.id,
      interestCount: 9,
    },
  ]

  for (const item of sampleListings) {
    const existing = await prisma.listing.findFirst({ where: { title: item.title } })
    if (!existing) {
      await prisma.listing.create({ data: item })
    }
  }
  console.log(`✅  ${sampleListings.length} sample listings seeded`)

  console.log('\n🎉  Seed complete!')
  console.log('   Admin:    admin@campussphere.dev  / Admin@1234')
  console.log('   Student1: alice@campussphere.dev  / Student@1234')
  console.log('   Student2: bob@campussphere.dev    / Student@1234')
}

main()
  .catch((e) => {
    console.error('Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
