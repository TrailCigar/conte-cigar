const express = require('express');
const path = require('path');
const fs = require('fs');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 统一处理图片路径：相对路径拼 baseUrl，清洗残留的本地开发地址
function processImageUrl(url, baseUrl) {
  if (typeof url !== 'string') return url;
  // 清洗 http://localhost:3000 等本地开发残留地址
  url = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, '');
  if (url.startsWith('/uploads/')) {
    return baseUrl + url;
  }
  return url;
}

function getSections(content, key) {
  if (!content[key]) {
    content[key] = {};
  }
  if (!Array.isArray(content[key].sections)) {
    content[key].sections = [];
  }
  return content[key].sections;
}

function normalizeSection(section, index) {
  return {
    id: section.id ?? String(index + 1),
    order: section.order ?? index + 1,
    ...section
  };
}

function findSectionIndex(sections, id) {
  return sections.findIndex((section, index) => String(section.id ?? index + 1) === String(id));
}

function normalizeBlog(blog) {
  const published = blog.is_published ?? blog.isPublished ?? false;
  return {
    ...blog,
    is_published: published,
    isPublished: published
  };
}

router.get('/public', (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    // processImageUrl 使用顶部定义的共享函数

    if (content.images) {
      for (const key in content.images) {
        if (typeof content.images[key] === 'string') {
          content.images[key] = processImageUrl(content.images[key], baseUrl);
        }
      }

      if (Array.isArray(content.images.carousel)) {
        const carouselBySection = {};
        content.images.carousel.forEach(slide => {
          const section = slide.section || 'home';
          if (!carouselBySection[section]) {
            carouselBySection[section] = [];
          }
          slide.image = processImageUrl(slide.image, baseUrl);
          carouselBySection[section].push(slide);
        });
        content.images.carousel = carouselBySection;
      }
    }

    if (content.products) {
      content.products.forEach(product => {
        product.image = processImageUrl(product.image, baseUrl);
      });
    }

    if (content.heritage && content.heritage.sections) {
      content.heritage.sections.forEach(section => {
        section.image = processImageUrl(section.image, baseUrl);
      });
    }

    if (content.craft && content.craft.sections) {
      content.craft.sections.forEach(section => {
        section.image = processImageUrl(section.image, baseUrl);
      });
    }

    res.json(content);
  } catch (err) {
    console.error('Error reading content:', err);
    res.status(500).json({ error: 'Failed to read content.' });
  }
});

router.get('/public/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const product = content.products.find(p => p.id === id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    // processImageUrl 使用顶部定义的共享函数

    product.image = processImageUrl(product.image, baseUrl);

    res.json(product);
  } catch (err) {
    console.error('Error reading product:', err);
    res.status(500).json({ error: 'Failed to read product.' });
  }
});

router.get('/', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    res.json(content);
  } catch (err) {
    console.error('Error reading content:', err);
    res.status(500).json({ error: 'Failed to read content.' });
  }
});

router.put('/site', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    content.site = { ...content.site, ...req.body };
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Site info updated successfully.', content: content.site });
  } catch (err) {
    console.error('Error updating site:', err);
    res.status(500).json({ error: 'Failed to update site info.' });
  }
});

router.put('/home-intro', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const { title, paragraph1, paragraph2, paragraph3 } = req.body;

    content.homeIntro = {
      ...(content.homeIntro || {}),
      title: title || '',
      paragraph1: paragraph1 || '',
      paragraph2: paragraph2 || '',
      paragraph3: paragraph3 || ''
    };

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Home intro updated successfully.', homeIntro: content.homeIntro });
  } catch (err) {
    console.error('Error updating home intro:', err);
    res.status(500).json({ error: 'Failed to update home intro.' });
  }
});

router.put('/products', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    content.products = req.body.products || [];

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Products updated successfully.', products: content.products });
  } catch (err) {
    console.error('Error updating products:', err);
    res.status(500).json({ error: 'Failed to update products.' });
  }
});

router.put('/products/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const productIndex = content.products.findIndex(p => p.id === id);
    if (productIndex === -1) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    content.products[productIndex] = {
      ...content.products[productIndex],
      ...req.body,
      id
    };

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Product updated successfully.', product: content.products[productIndex] });
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

router.put('/heritage', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    content.heritage = { ...content.heritage, ...req.body };
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Heritage updated successfully.', heritage: content.heritage });
  } catch (err) {
    console.error('Error updating heritage:', err);
    res.status(500).json({ error: 'Failed to update heritage.' });
  }
});

router.put('/heritage/section/:index', authenticateToken, (req, res) => {
  try {
    const { index } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const sectionIndex = parseInt(index);
    if (sectionIndex < 0 || sectionIndex >= content.heritage.sections.length) {
      return res.status(404).json({ error: 'Section not found.' });
    }

    content.heritage.sections[sectionIndex] = {
      ...content.heritage.sections[sectionIndex],
      ...req.body
    };

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Heritage section updated successfully.', section: content.heritage.sections[sectionIndex] });
  } catch (err) {
    console.error('Error updating heritage section:', err);
    res.status(500).json({ error: 'Failed to update heritage section.' });
  }
});

router.get('/heritage', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    const sections = getSections(content, 'heritage').map((section, index) => {
      const normalized = normalizeSection(section, index);
      normalized.image = processImageUrl(normalized.image, baseUrl);
      return normalized;
    });

    res.json(sections);
  } catch (err) {
    console.error('Error reading heritage sections:', err);
    res.status(500).json({ error: 'Failed to read heritage sections.' });
  }
});

router.get('/heritage/:id', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'heritage');
    const sectionIndex = findSectionIndex(sections, req.params.id);

    if (sectionIndex === -1) {
      return res.status(404).json({ error: 'Heritage section not found.' });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const section = normalizeSection(sections[sectionIndex], sectionIndex);
    section.image = processImageUrl(section.image, baseUrl);
    res.json(section);
  } catch (err) {
    console.error('Error reading heritage section:', err);
    res.status(500).json({ error: 'Failed to read heritage section.' });
  }
});

router.post('/heritage', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'heritage');

    const newSection = {
      id: Date.now().toString(),
      ...req.body,
      order: req.body.order || sections.length + 1
    };

    sections.push(newSection);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Heritage section created successfully.', section: newSection });
  } catch (err) {
    console.error('Error creating heritage section:', err);
    res.status(500).json({ error: 'Failed to create heritage section.' });
  }
});

router.put('/heritage/:id', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'heritage');
    const sectionIndex = findSectionIndex(sections, req.params.id);

    if (sectionIndex === -1) {
      return res.status(404).json({ error: 'Heritage section not found.' });
    }

    const current = normalizeSection(sections[sectionIndex], sectionIndex);
    sections[sectionIndex] = {
      ...current,
      ...req.body,
      id: current.id
    };

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Heritage section updated successfully.', section: sections[sectionIndex] });
  } catch (err) {
    console.error('Error updating heritage section:', err);
    res.status(500).json({ error: 'Failed to update heritage section.' });
  }
});

router.delete('/heritage/:id', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'heritage');
    const sectionIndex = findSectionIndex(sections, req.params.id);

    if (sectionIndex === -1) {
      return res.status(404).json({ error: 'Heritage section not found.' });
    }

    sections.splice(sectionIndex, 1);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Heritage section deleted successfully.' });
  } catch (err) {
    console.error('Error deleting heritage section:', err);
    res.status(500).json({ error: 'Failed to delete heritage section.' });
  }
});

router.put('/craft', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    content.craft = { ...content.craft, ...req.body };
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Craft updated successfully.', craft: content.craft });
  } catch (err) {
    console.error('Error updating craft:', err);
    res.status(500).json({ error: 'Failed to update craft.' });
  }
});

router.put('/craft/section/:index', authenticateToken, (req, res) => {
  try {
    const { index } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const sectionIndex = parseInt(index);
    if (sectionIndex < 0 || sectionIndex >= content.craft.sections.length) {
      return res.status(404).json({ error: 'Section not found.' });
    }

    content.craft.sections[sectionIndex] = {
      ...content.craft.sections[sectionIndex],
      ...req.body
    };

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Craft section updated successfully.', section: content.craft.sections[sectionIndex] });
  } catch (err) {
    console.error('Error updating craft section:', err);
    res.status(500).json({ error: 'Failed to update craft section.' });
  }
});

router.get('/craft', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    const sections = getSections(content, 'craft').map((section, index) => {
      const normalized = normalizeSection(section, index);
      normalized.image = processImageUrl(normalized.image, baseUrl);
      return normalized;
    });

    res.json(sections);
  } catch (err) {
    console.error('Error reading craft sections:', err);
    res.status(500).json({ error: 'Failed to read craft sections.' });
  }
});

router.get('/craft/:id', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'craft');
    const sectionIndex = findSectionIndex(sections, req.params.id);

    if (sectionIndex === -1) {
      return res.status(404).json({ error: 'Craft section not found.' });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const section = normalizeSection(sections[sectionIndex], sectionIndex);
    section.image = processImageUrl(section.image, baseUrl);
    res.json(section);
  } catch (err) {
    console.error('Error reading craft section:', err);
    res.status(500).json({ error: 'Failed to read craft section.' });
  }
});

router.post('/craft', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'craft');

    const newSection = {
      id: Date.now().toString(),
      ...req.body,
      order: req.body.order || sections.length + 1
    };

    sections.push(newSection);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Craft section created successfully.', section: newSection });
  } catch (err) {
    console.error('Error creating craft section:', err);
    res.status(500).json({ error: 'Failed to create craft section.' });
  }
});

router.put('/craft/:id', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'craft');
    const sectionIndex = findSectionIndex(sections, req.params.id);

    if (sectionIndex === -1) {
      return res.status(404).json({ error: 'Craft section not found.' });
    }

    const current = normalizeSection(sections[sectionIndex], sectionIndex);
    sections[sectionIndex] = {
      ...current,
      ...req.body,
      id: current.id
    };

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Craft section updated successfully.', section: sections[sectionIndex] });
  } catch (err) {
    console.error('Error updating craft section:', err);
    res.status(500).json({ error: 'Failed to update craft section.' });
  }
});

router.delete('/craft/:id', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    const sections = getSections(content, 'craft');
    const sectionIndex = findSectionIndex(sections, req.params.id);

    if (sectionIndex === -1) {
      return res.status(404).json({ error: 'Craft section not found.' });
    }

    sections.splice(sectionIndex, 1);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Craft section deleted successfully.' });
  } catch (err) {
    console.error('Error deleting craft section:', err);
    res.status(500).json({ error: 'Failed to delete craft section.' });
  }
});

router.put('/contact', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    content.contact = { ...content.contact, ...req.body };
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Contact info updated successfully.', contact: content.contact });
  } catch (err) {
    console.error('Error updating contact:', err);
    res.status(500).json({ error: 'Failed to update contact.' });
  }
});

router.put('/images/:key', authenticateToken, (req, res) => {
  try {
    const { key } = req.params;
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'Image URL is required.' });
    }

    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    if (!content.images) {
      content.images = {};
    }

    content.images[key] = url;
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Image updated successfully.', image: content.images[key] });
  } catch (err) {
    console.error('Error updating image:', err);
    res.status(500).json({ error: 'Failed to update image.' });
  }
});

router.put('/images/carousel', authenticateToken, (req, res) => {
  try {
    const { carousel } = req.body;

    if (!carousel || !Array.isArray(carousel)) {
      return res.status(400).json({ error: 'Carousel data must be an array.' });
    }

    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    if (!content.images) {
      content.images = {};
    }

    content.images.carousel = carousel;
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Carousel updated successfully.', carousel: content.images.carousel });
  } catch (err) {
    console.error('Error updating carousel:', err);
    res.status(500).json({ error: 'Failed to update carousel.' });
  }
});

router.get('/products', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    // processImageUrl 使用顶部定义的共享函数

    const products = content.products || [];
    products.forEach(product => {
      product.image = processImageUrl(product.image, baseUrl);
    });

    res.json(products);
  } catch (err) {
    console.error('Error reading products:', err);
    res.status(500).json({ error: 'Failed to read products.' });
  }
});

router.get('/carousel', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    // processImageUrl 使用顶部定义的共享函数

    const carousel = content.images?.carousel || [];
    if (Array.isArray(carousel)) {
      carousel.forEach(slide => {
        slide.image = processImageUrl(slide.image, baseUrl);
      });
    }

    res.json(carousel);
  } catch (err) {
    console.error('Error reading carousel:', err);
    res.status(500).json({ error: 'Failed to read carousel.' });
  }
});

router.get('/carousel/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    // processImageUrl 使用顶部定义的共享函数

    const carousel = content.images?.carousel || [];
    const slide = carousel.find(s => s.id == id || s.id === id);

    if (!slide) {
      return res.status(404).json({ error: 'Slide not found.' });
    }

    slide.image = processImageUrl(slide.image, baseUrl);
    res.json(slide);
  } catch (err) {
    console.error('Error reading carousel slide:', err);
    res.status(500).json({ error: 'Failed to read slide.' });
  }
});

router.post('/carousel', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    if (!content.images) {
      content.images = {};
    }
    if (!content.images.carousel) {
      content.images.carousel = [];
    }

    const newSlide = {
      id: Date.now().toString(),
      ...req.body,
      order: req.body.order || content.images.carousel.length + 1
    };

    content.images.carousel.push(newSlide);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Slide added successfully.', slide: newSlide });
  } catch (err) {
    console.error('Error adding slide:', err);
    res.status(500).json({ error: 'Failed to add slide.' });
  }
});

router.put('/carousel/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    if (!content.images?.carousel || !Array.isArray(content.images.carousel)) {
      return res.status(404).json({ error: 'Carousel not found.' });
    }

    const slideIndex = content.images.carousel.findIndex(s => String(s.id) === String(id));
    if (slideIndex === -1) {
      return res.status(404).json({ error: 'Slide not found.' });
    }

    content.images.carousel[slideIndex] = {
      ...content.images.carousel[slideIndex],
      ...req.body,
      id
    };

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Slide updated successfully.', slide: content.images.carousel[slideIndex] });
  } catch (err) {
    console.error('Error updating slide:', err);
    res.status(500).json({ error: 'Failed to update slide.' });
  }
});

router.delete('/carousel/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    if (!content.images?.carousel || !Array.isArray(content.images.carousel)) {
      return res.status(404).json({ error: 'Carousel not found.' });
    }

    const slideIndex = content.images.carousel.findIndex(s => String(s.id) === String(id));
    if (slideIndex === -1) {
      return res.status(404).json({ error: 'Slide not found.' });
    }

    content.images.carousel.splice(slideIndex, 1);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Slide deleted successfully.' });
  } catch (err) {
    console.error('Error deleting slide:', err);
    res.status(500).json({ error: 'Failed to delete slide.' });
  }
});

router.get('/blogs', (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));
    
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    // processImageUrl 使用顶部定义的共享函数

    const blogs = content.blogs || [];
    const normalizedBlogs = blogs.map(blog => {
      const normalized = normalizeBlog(blog);
      normalized.image = processImageUrl(normalized.image, baseUrl);
      return normalized;
    });

    res.json(normalizedBlogs);
  } catch (err) {
    console.error('Error reading blogs:', err);
    res.status(500).json({ error: 'Failed to read blogs.' });
  }
});

router.get('/blogs/:id', (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const blog = content.blogs.find(b => String(b.id) === String(id));
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found.' });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const normalizedBlog = normalizeBlog(blog);
    normalizedBlog.image = processImageUrl(normalizedBlog.image, baseUrl);

    res.json(normalizedBlog);
  } catch (err) {
    console.error('Error reading blog:', err);
    res.status(500).json({ error: 'Failed to read blog.' });
  }
});

router.post('/blogs', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    if (!content.blogs) {
      content.blogs = [];
    }

    const newBlog = normalizeBlog({
      id: Date.now().toString(),
      ...req.body,
      is_published: req.body.is_published ?? req.body.isPublished ?? false,
      date: req.body.date || new Date().toISOString().split('T')[0]
    });

    content.blogs.push(newBlog);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Blog created successfully.', blog: newBlog });
  } catch (err) {
    console.error('Error creating blog:', err);
    res.status(500).json({ error: 'Failed to create blog.' });
  }
});

router.put('/blogs/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const blogIndex = content.blogs.findIndex(b => String(b.id) === String(id));
    if (blogIndex === -1) {
      return res.status(404).json({ error: 'Blog not found.' });
    }

    content.blogs[blogIndex] = normalizeBlog({
      ...content.blogs[blogIndex],
      ...req.body,
      id: content.blogs[blogIndex].id
    });

    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));
    res.json({ message: 'Blog updated successfully.', blog: content.blogs[blogIndex] });
  } catch (err) {
    console.error('Error updating blog:', err);
    res.status(500).json({ error: 'Failed to update blog.' });
  }
});

router.delete('/blogs/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const blogIndex = content.blogs.findIndex(b => String(b.id) === String(id));
    if (blogIndex === -1) {
      return res.status(404).json({ error: 'Blog not found.' });
    }

    content.blogs.splice(blogIndex, 1);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Blog deleted successfully.' });
  } catch (err) {
    console.error('Error deleting blog:', err);
    res.status(500).json({ error: 'Failed to delete blog.' });
  }
});

router.get('/products/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const product = content.products.find(p => p.id === id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    // processImageUrl 使用顶部定义的共享函数

    product.image = processImageUrl(product.image, baseUrl);

    res.json(product);
  } catch (err) {
    console.error('Error reading product:', err);
    res.status(500).json({ error: 'Failed to read product.' });
  }
});

router.post('/products', authenticateToken, (req, res) => {
  try {
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    if (!content.products) {
      content.products = [];
    }

    const newProduct = req.body;
    if (!newProduct.id) {
      newProduct.id = Date.now().toString();
    }

    content.products.push(newProduct);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Product added successfully.', product: newProduct });
  } catch (err) {
    console.error('Error adding product:', err);
    res.status(500).json({ error: 'Failed to add product.' });
  }
});

router.delete('/products/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const contentFile = path.join(__dirname, '../data/content.json');
    const content = JSON.parse(fs.readFileSync(contentFile, 'utf8'));

    const productIndex = content.products.findIndex(p => p.id === id);
    if (productIndex === -1) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    content.products.splice(productIndex, 1);
    fs.writeFileSync(contentFile, JSON.stringify(content, null, 2));

    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

module.exports = router;
