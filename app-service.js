/**
 * AgranusaService - Implementasi logika Code.gs untuk Web App (Vercel)
 * Menyimpan data di localStorage browser dengan struktur PROJECTS & MATERIALS
 * yang identik dengan Google Sheets di Code.gs.txt.
 */
(function (global) {
  const STORAGE_PROJECTS = 'agranusa_projects_v1';
  const STORAGE_MATERIALS = 'agranusa_materials_v1';
  const STORAGE_SEEDED = 'agranusa_seeded_v1';

  function generateId(prefix) {
    const chars = 'ABCDEF0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `${prefix}-${code}`;
  }

  function initializeDatabase() {
    if (!localStorage.getItem(STORAGE_SEEDED)) {
      const now = new Date().toISOString();
      const sampleProjectId = 'PRJ-E6D5AA78';

      const initialProjects = [
        {
          'Project ID': sampleProjectId,
          'Nama Project': 'RENOVASI PUMP ROOM & FILTER',
          'Tujuan': 'MASTER PLAN',
          'Tanggal Master Plan': '2026-11-05',
          'Departemen': 'Engineering Dept.',
          'Tingkat Urgensi': 9,
          'Keterangan Project': 'Pipa utama mengalami kebocoran parah.',
          'Detail Khusus': {},
          'Foto Bukti': [],
          'Created At': now,
          'Updated At': now
        }
      ];

      const initialMaterials = [
        {
          'Material ID': 'MAT-10000001',
          'Project ID': sampleProjectId,
          'Nama Material': 'Pipa PVC AW 3 Inch (Wavin)',
          'Jumlah': 4,
          'Satuan': 'Batang',
          'Harga Satuan': 120000,
          'Total Harga': 480000,
          'Keterangan': 'Untuk saluran utama',
          'Created At': now,
          'Updated At': now
        },
        {
          'Material ID': 'MAT-10000002',
          'Project ID': sampleProjectId,
          'Nama Material': 'Lem Pipa PVC TruGlue',
          'Jumlah': 2,
          'Satuan': 'Can',
          'Harga Satuan': 45000,
          'Total Harga': 90000,
          'Keterangan': 'tidak terisi',
          'Created At': now,
          'Updated At': now
        },
        {
          'Material ID': 'MAT-10000003',
          'Project ID': sampleProjectId,
          'Nama Material': 'Semen Gresik 40kg',
          'Jumlah': 1,
          'Satuan': 'Sak',
          'Harga Satuan': 65000,
          'Total Harga': 65000,
          'Keterangan': 'Menutup bobokan',
          'Created At': now,
          'Updated At': now
        },
        {
          'Material ID': 'MAT-10000004',
          'Project ID': sampleProjectId,
          'Nama Material': 'Stop Kontak Broco',
          'Jumlah': 3,
          'Satuan': 'Pcs',
          'Harga Satuan': 18000,
          'Total Harga': 54000,
          'Keterangan': 'Area basah',
          'Created At': now,
          'Updated At': now
        }
      ];

      localStorage.setItem(STORAGE_PROJECTS, JSON.stringify(initialProjects));
      localStorage.setItem(STORAGE_MATERIALS, JSON.stringify(initialMaterials));
      localStorage.setItem(STORAGE_SEEDED, '1');
    }
  }

  function readProjects() {
    initializeDatabase();
    return JSON.parse(localStorage.getItem(STORAGE_PROJECTS) || '[]');
  }

  function readMaterials() {
    initializeDatabase();
    return JSON.parse(localStorage.getItem(STORAGE_MATERIALS) || '[]');
  }

  function writeProjects(projects) {
    localStorage.setItem(STORAGE_PROJECTS, JSON.stringify(projects));
  }

  function writeMaterials(materials) {
    localStorage.setItem(STORAGE_MATERIALS, JSON.stringify(materials));
  }

  const AgranusaService = {
    async getDashboardData() {
      const projects = readProjects();
      const materials = readMaterials();

      if (projects.length === 0) {
        return {
          list: [],
          summary: { totalProject: 0, totalItem: 0, totalBiaya: 0, highUrgencyCount: 0 }
        };
      }

      const materialGroups = {};
      let totalBiayaGlobal = 0;
      let highUrgencyGlobal = 0;
      let validMaterialCount = 0;

      projects.forEach((p) => {
        const urgensi = Number(p['Tingkat Urgensi']) || 0;
        if (urgensi >= 9) highUrgencyGlobal++;
      });

      materials.forEach((m) => {
        const pId = m['Project ID'];
        if (!pId) return;
        validMaterialCount++;
        const totalHarga = Number(m['Total Harga']) || 0;
        if (!materialGroups[pId]) {
          materialGroups[pId] = { count: 0, totalCost: 0 };
        }
        materialGroups[pId].count++;
        materialGroups[pId].totalCost += totalHarga;
        totalBiayaGlobal += totalHarga;
      });

      const list = projects.map((p) => {
        const pId = p['Project ID'];
        const matInfo = materialGroups[pId] || { count: 0, totalCost: 0 };
        return {
          'Project ID': pId,
          'Nama Project': p['Nama Project'],
          'Tujuan': p['Tujuan'] || 'MASTER PLAN',
          'Tanggal Master Plan': p['Tanggal Master Plan'],
          'Total Material': matInfo.count,
          'Estimasi Biaya': matInfo.totalCost,
          'Urgensi Tertinggi': Number(p['Tingkat Urgensi']) || 0,
          'Jumlah Foto': Array.isArray(p['Foto Bukti']) ? p['Foto Bukti'].length : 0
        };
      });

      list.reverse();

      return {
        list,
        summary: {
          totalProject: list.length,
          totalItem: validMaterialCount,
          totalBiaya: totalBiayaGlobal,
          highUrgencyCount: highUrgencyGlobal
        }
      };
    },

    async saveMasterPlan(payload) {
      try {
        const project = payload.project;
        const materialsInput = payload.materials || [];
        const existingProjectId = payload.projectId;
        const tujuan = (project && project.tujuan) ? String(project.tujuan).toUpperCase() : 'MASTER PLAN';
        const requiresMaterials = tujuan === 'MASTER PLAN' || tujuan === 'RAB';

        if (!project || !project.namaProject) {
          throw new Error('Nama project / judul dokumen tidak boleh kosong.');
        }
        if (requiresMaterials && materialsInput.length === 0) {
          throw new Error('Data material tidak boleh kosong untuk ' + tujuan + '.');
        }

        const validMaterials = [];
        const timestamp = new Date().toISOString();

        materialsInput.forEach((mat) => {
          if (mat.nama && mat.nama.trim() !== '' && Number(mat.jumlah) > 0 && Number(mat.harga) >= 0) {
            const totalHarga = Number(mat.jumlah) * Number(mat.harga);
            const ketMat = mat.keterangan && mat.keterangan.trim() !== '' ? mat.keterangan.trim() : 'tidak terisi';
            validMaterials.push({
              'Material ID': generateId('MAT'),
              'Project ID': existingProjectId || '',
              'Nama Material': mat.nama.trim(),
              'Jumlah': Number(mat.jumlah),
              'Satuan': mat.satuan,
              'Harga Satuan': Number(mat.harga),
              'Total Harga': totalHarga,
              'Keterangan': ketMat,
              'Created At': timestamp,
              'Updated At': timestamp
            });
          }
        });

        if (requiresMaterials && validMaterials.length === 0) {
          throw new Error('Tidak ada satupun material yang valid untuk disimpan.');
        }

        const projects = readProjects();
        let allMaterials = readMaterials();
        let projectId = existingProjectId;

        const photosInput = Array.isArray(project.fotos) ? project.fotos : [];
        const detailKhusus = project.detailKhusus && typeof project.detailKhusus === 'object' ? project.detailKhusus : {};

        if (projectId) {
          const idx = projects.findIndex((p) => p['Project ID'] === projectId);
          if (idx === -1) {
            throw new Error('Project tidak ditemukan untuk diupdate.');
          }
          projects[idx] = {
            ...projects[idx],
            'Nama Project': project.namaProject.trim().toUpperCase(),
            'Tujuan': tujuan,
            'Tanggal Master Plan': project.tanggal,
            'Departemen': 'Engineering Dept.',
            'Tingkat Urgensi': Number(project.urgensi) || 5,
            'Keterangan Project': project.keterangan && project.keterangan.trim() !== '' ? project.keterangan.trim() : '-',
            'Detail Khusus': detailKhusus,
            'Foto Bukti': photosInput,
            'Updated At': timestamp
          };
          allMaterials = allMaterials.filter((m) => m['Project ID'] !== projectId);
        } else {
          projectId = generateId('PRJ');
          projects.push({
            'Project ID': projectId,
            'Nama Project': project.namaProject.trim().toUpperCase(),
            'Tujuan': tujuan,
            'Tanggal Master Plan': project.tanggal,
            'Departemen': 'Engineering Dept.',
            'Tingkat Urgensi': Number(project.urgensi) || 5,
            'Keterangan Project': project.keterangan && project.keterangan.trim() !== '' ? project.keterangan.trim() : '-',
            'Detail Khusus': detailKhusus,
            'Foto Bukti': photosInput,
            'Created At': timestamp,
            'Updated At': timestamp
          });
        }

        validMaterials.forEach((m) => {
          m['Project ID'] = projectId;
          allMaterials.push(m);
        });

        writeProjects(projects);
        writeMaterials(allMaterials);

        return {
          success: true,
          message: existingProjectId ? `${tujuan} berhasil diperbarui!` : `${tujuan} berhasil disimpan!`
        };
      } catch (error) {
        return { success: false, message: error.message };
      }
    },

    async getProjectDetail(projectId) {
      const projects = readProjects();
      const found = projects.find((p) => p['Project ID'] === projectId);
      if (!found) throw new Error('Project tidak ditemukan.');

      const projectInfo = {
        'Project ID': found['Project ID'],
        'Nama Project': found['Nama Project'],
        'Tujuan': found['Tujuan'] || 'MASTER PLAN',
        'Tanggal': found['Tanggal Master Plan'],
        'Departemen': found['Departemen'],
        'Urgensi': found['Tingkat Urgensi'],
        'Keterangan': found['Keterangan Project'],
        'DetailKhusus': found['Detail Khusus'] || {},
        'Fotos': Array.isArray(found['Foto Bukti']) ? found['Foto Bukti'] : []
      };

      const materials = readMaterials()
        .filter((m) => m['Project ID'] === projectId)
        .map((m) => ({
          'Material ID': m['Material ID'],
          'Project ID': m['Project ID'],
          'Nama Material': m['Nama Material'],
          'Jumlah': m['Jumlah'],
          'Satuan': m['Satuan'],
          'Harga Satuan': m['Harga Satuan'],
          'Total Harga': m['Total Harga'],
          'Keterangan': !m['Keterangan'] || String(m['Keterangan']).trim() === '' || m['Keterangan'] === '-'
            ? 'tidak terisi'
            : m['Keterangan']
        }));

      return { project: projectInfo, materials };
    },

    async deleteProject(projectId) {
      try {
        const projects = readProjects();
        const exists = projects.some((p) => p['Project ID'] === projectId);
        if (!exists) {
          return { success: false, message: 'Project tidak ditemukan.' };
        }

        const nextProjects = projects.filter((p) => p['Project ID'] !== projectId);
        const nextMaterials = readMaterials().filter((m) => m['Project ID'] !== projectId);

        writeProjects(nextProjects);
        writeMaterials(nextMaterials);

        return { success: true, message: 'Project berhasil dihapus.' };
      } catch (error) {
        return { success: false, message: error.message };
      }
    },

    async getProjectList() {
      return readProjects()
        .map((p) => ({ id: p['Project ID'], name: p['Nama Project'] }))
        .sort((a, b) => a.name.localeCompare(b.name));
    }
  };

  global.AgranusaService = AgranusaService;
})(window);
