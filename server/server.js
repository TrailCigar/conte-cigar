const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const contentRoutes = require('./routes/content');
const uploadRoutes = require('./routes/upload');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/ingo', express.static(path.join(__dirname, '../admin')));
app.use(express.static(path.join(__dirname, '../public')));
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use('/uploads', express.static(path.join(__dirname, './uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/upload', uploadRoutes);

app.get('/ingo/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../admin/index.html'));
});

app.get('/ingo/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '../admin/dashboard.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

const dataDir = path.join(__dirname, './data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const uploadsDir = path.join(__dirname, './uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const usersFile = path.join(dataDir, 'users.json');
if (!fs.existsSync(usersFile)) {
  const initialUsers = [
    {
      id: 1,
      username: 'king1001',
      password: '$2a$10$2r3VA/cdf0QsBBh34PW9TOUWWY3lSt0ltDpSR9QO9cHfmEuxquW7e',
      role: 'admin',
      createdAt: new Date().toISOString()
    }
  ];
  fs.writeFileSync(usersFile, JSON.stringify(initialUsers, null, 2));
}

const contentFile = path.join(dataDir, 'content.json');
if (!fs.existsSync(contentFile)) {
  const initialContent = {
    site: {
      title: 'Conte Cigar',
      tagline: 'The Embers of Power, The Weight of Responsibility',
      description: 'Premium handcrafted cigars since 1940'
    },
    products: [
      {
        id: 'padrino',
        name: 'The Padrino Series',
        subtitle: 'The Godfather Series - Legend Reborn',
        description: 'The Padrino Series is our magnum opus - a perfect recreation of the private blend crafted for discerning clientele in 1940s Manhattan.',
        image: 'https://neeko-copilot.bytedance.net/api/text2image?prompt=four%20premium%20cigars%20with%20luxury%20gold%20and%20purple%20labels%20on%20wooden%20surface%20with%20tropical%20street%20background%20high%20end%20product%20photography&image_size=landscape_4_3',
        specs: {
          wrapper: 'Dominican Corojo',
          binder: 'Dominican Habano',
          filler: 'Dominican Ligero',
          aging: '10+ years',
          strength: 'Medium-Full',
          size: 'Robusto 5.5" x 50'
        },
        flavor: {
          opening: 'Bold, spicy, with hints of black pepper',
          mid: 'Creamy sweetness, cedar, and roasted nuts',
          finish: 'Dark chocolate, aged oak, leather'
        }
      },
      {
        id: 'reserva',
        name: 'The Reserva Series',
        subtitle: 'The Collection Series - Ultimate Private Reserve',
        description: 'The Reserva Series represents our ultimate commitment to perfection. Designed for those who pursue the ultimate rich experience.',
        image: 'https://neeko-copilot.bytedance.net/api/text2image?prompt=luxury%20cigars%20with%20green%20and%20gold%20labels%20arranged%20in%20elegant%20wooden%20cigar%20box%20premium%20product%20photography&image_size=landscape_4_3',
        specs: {
          wrapper: 'Dominican Oscuro',
          binder: 'Dominican Criollo',
          filler: 'Dominican Piloto Cubano',
          aging: '15+ years',
          strength: 'Full',
          size: 'Churchill 7" x 48'
        },
        flavor: {
          opening: 'Earthy, espresso, dried fruit',
          mid: 'Rich caramel, cinnamon, dark roast coffee',
          finish: 'Vanilla bean, aged tobacco, molasses'
        }
      },
      {
        id: 'limited',
        name: 'Edición Limitada',
        subtitle: 'Limited Edition - Rare & Exclusive',
        description: 'Our Edición Limitada represents the pinnacle of Conte craftsmanship. Each year, only 200 hand-numbered boxes are produced.',
        image: 'https://neeko-copilot.bytedance.net/api/text2image?prompt=luxury%20cigars%20with%20green%20and%20gold%20labels%20in%20elegant%20wooden%20cigar%20box%20detail%20shot%20premium%20product%20photography%20close%20up&image_size=landscape_4_3',
        specs: {
          wrapper: 'Ecuadorian Habano',
          binder: 'Dominican San Andrés',
          filler: 'Dominican & Nicaraguan',
          aging: '18+ years',
          strength: 'Full-Bodied',
          size: 'Perfecto Round'
        },
        flavor: {
          opening: 'Blackcurrant, dark chocolate, black pepper',
          mid: 'Orange zest, nutmeg, leather',
          finish: 'Oak, clove, lingering sweetness'
        }
      }
    ],
    heritage: {
      title: 'Our Heritage',
      subtitle: 'From Shadows to Sunlight',
      sections: [
        {
          year: '1940s',
          title: 'The Highest Pact in New York\'s Shadows',
          content: 'In the private studies behind Manhattan\'s glittering facade, the Conte family crafted unique tributes for powerful families.'
        },
        {
          year: '1960s',
          title: 'The Second Generation\'s Steadfastness',
          content: 'The second generation inherited the family business and established an even more exclusive club-style service model in New York.'
        },
        {
          year: '1980s',
          title: 'The Call of the Soul',
          content: 'As globalization arrived, the third generation began to contemplate a fundamental question: Where should true Conte quality be rooted?'
        },
        {
          year: '1990',
          title: 'Return to the Soul\'s Homeland',
          content: 'A historic moment arrived. The Conte family acquired fertile estates in La Romana province.'
        }
      ]
    },
    craft: {
      title: 'Craft & Philosophy',
      subtitle: 'Mastery of Earth and Time',
      sections: [
        {
          title: 'The Gift of Dominican',
          content: 'Conte\'s roots run deep in the fertile red soil of the Dominican Republic.',
          image: ''
        },
        {
          title: 'Ninth-Dan Master Craft',
          content: 'At Conte, roller training is a rigorous fifteen-year journey.',
          image: ''
        },
        {
          title: 'Hand Selection',
          content: 'Every tobacco leaf used in Conte cigars undergoes rigorous manual selection.',
          image: ''
        },
        {
          title: 'Time-Honored Aging',
          content: 'Time is Conte\'s secret ingredient. All tobacco for The Padrino series undergoes at least ten years of aging.',
          image: ''
        }
      ]
    },
    contact: {
      headquarters: 'La Romana, Dominican Republic',
      newYork: 'Manhattan, New York',
      email: 'info@contecigar.com',
      vipEmail: 'vip@contecigar.com',
      phone: '+1 (809) XXX-XXXX',
      nyPhone: '+1 (212) XXX-XXXX'
    }
  };
  fs.writeFileSync(contentFile, JSON.stringify(initialContent, null, 2));
}

app.listen(PORT, () => {
  console.log(`🍃 Conte Cigar Admin System running at http://localhost:${PORT}`);
  console.log(`📝 Admin Panel: http://localhost:${PORT}/ingo/login`);
  console.log(`🌐 Website: http://localhost:${PORT}/public`);
});