// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "About",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-research",
          title: "Research",
          description: "Computational modeling, artificial intelligence and medical imaging for cardiovascular and respiratory medicine.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/research/";
          },
        },{id: "nav-publications",
          title: "Publications",
          description: "Peer-reviewed papers and doctoral work, newest first.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/publications/";
          },
        },{id: "nav-tools-and-software",
          title: "Tools and software",
          description: "Research tools that run in your browser, and the open-source software behind my work in computational medicine.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/tools/";
          },
        },{id: "nav-talks",
          title: "Talks",
          description: "Keynotes, conference presentations, workshops and other speaking.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/talks/";
          },
        },{id: "nav-teaching",
          title: "Teaching",
          description: "Teaching philosophy, courses, student feedback and mentoring.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/teaching/";
          },
        },{id: "nav-writing",
          title: "Writing",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/blog/";
          },
        },{id: "nav-cv",
          title: "CV",
          description: "Education, research, publications, teaching and service.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/cv/";
          },
        },{
        id: "tool-tools-seqseg",
        title: "Try SeqSeg",
        description: "Trace a coronary artery from a single seed point with a browser version of SeqSeg.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/seqseg/";
        },
      },{
        id: "tool-tools-seqseg-challenge",
        title: "Trace faster than SeqSeg",
        description: "Race SeqSeg along a coronary artery. Click along the left anterior descending artery in a real coronary CT, get scored against an expert reference, then watch a replay of how the neural network traced the same vessel, step by step.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/seqseg-challenge/";
        },
      },{
        id: "tool-tools-seqseg-how-it-works",
        title: "How SeqSeg traces a vessel",
        description: "Watch SeqSeg trace a coronary artery live in your browser, slowed down so you can follow each step: the box it cuts, what its neural network predicts, where the vessel leaves the box, and where it steps next.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/seqseg/how-it-works/";
        },
      },{
        id: "tool-tools-scan-check",
        title: "Scan check",
        description: "Check any CT or MRI scan for basic quality problems, such as missing or clipped values, empty or duplicate slices, thick or tilted slices, cut-off anatomy, noise and metal.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/scan-check/";
        },
      },{
        id: "tool-tools-vessel-check",
        title: "Aorta and pulmonary CT check",
        description: "Check whether a contrast CT is good enough to segment the aorta or the pulmonary arteries, from contrast, noise, edge contrast, timing, streaks and coverage.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/vessel-check/";
        },
      },{
        id: "tool-tools-ccta-contrast",
        title: "CCTA Quality Assessment",
        description: "Measure aortic root attenuation, noise, SNR and CNR in one or more 2D or 3D regions, trace the coronaries to measure contrast along each vessel, and export a CSV or PDF report.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/ccta-contrast/";
        },
      },{
        id: "tool-tools-test-set-size",
        title: "Test set size calculator",
        description: "Work out how precise a mean Dice score will be, how many test cases a study needs (its sample size), and how many it takes to show that one method beats another. Paste scores from a pilot run to estimate the spread.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/test-set-size/";
        },
      },{
        id: "tool-tools-reproducibility",
        title: "Reproducibility README builder",
        description: "Answer a few questions about your code, data and experiments, and get the \"Reproducing the results\" section of a README and a CITATION.cff file, with a checklist of what a reader would still have to guess.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/reproducibility/";
        },
      },{
        id: "tool-tools-spot-the-flaw",
        title: "Spot the flaw",
        description: "Review a short made-up segmentation paper with eight planted problems, such as data leakage, tuning on the test set and the wrong statistical test. Click the sentences you would question, then see what you found and how to fix each one.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/spot-the-flaw/";
        },
      },{
        id: "tool-tools-read-a-paper",
        title: "Read a paper in three passes",
        description: "A timed companion for reading a research paper in three passes, from a ten-minute survey to a deep rebuild, with prompts for each pass, a checklist for medical imaging and machine learning papers, and notes you can download as Markdown.",
        section: "Browser tools",
        handler: () => {
          window.location.href = "/tools/read-a-paper/";
        },
      },{
    id: "guides-research-workflow",
    title: "Research workflow",
    description: "A map of a research project, from the first question to shared code and data, with guides and tools for each stage: reading papers, planning a study, checking data and results, and sharing.",
    section: "Browser tools",
    handler: () => {
      window.location.href = "/guides/";
    },
  },
  {
    id: "story-scan-to-simulation",
    title: "From scan to simulation",
    description: "Scroll through how one coronary CT scan becomes a 3D model ready for a blood flow simulation: slices, filtering, SeqSeg tracing, centerlines, the model and the simulation set-up.",
    section: "Research",
    handler: () => {
      window.location.href = "/research/scan-to-simulation/";
    },
  },
  {
    id: "tool-seqseg-how-it-works",
    title: "How SeqSeg traces a vessel",
    description: "Watch SeqSeg trace a coronary artery live in your browser, one box at a time: the box, the network's prediction, the exits and the next point.",
    section: "Browser tools",
    handler: () => {
      window.location.href = "/tools/seqseg/how-it-works/";
    },
  },{
      id: "software-seqseg",
      title: "SeqSeg",
      description: "Deep learning framework for automated vascular segmentation and model construction from CT and MR images.",
      section: "Software",
      handler: () => {
          window.open("https://github.com/numisveinsson/SeqSeg", "_blank");
      },
    },{
      id: "software-meshgrow",
      title: "MeshGrow",
      description: "Unified pipeline for building simulation-ready cardiac and vascular meshes from CT and MR images.",
      section: "Software",
      handler: () => {
          window.open("https://github.com/numisveinsson/MeshGrow", "_blank");
      },
    },{
      id: "software-miros",
      title: "MIROS",
      description: "Medical image to patient-specific reduced-order hemodynamic simulation in minutes, integrating SeqSeg with SimVascular's 1D and 0D solvers.",
      section: "Software",
      handler: () => {
          window.open("https://github.com/BryannGan/MIROS", "_blank");
      },
    },{
      id: "software-simvascular",
      title: "SimVascular",
      description: "Open-source platform for patient-specific blood flow simulation. I contribute software, documentation and user support.",
      section: "Software",
      handler: () => {
          window.open("https://github.com/SimVascular/SimVascular", "_blank");
      },
    },{
      id: "software-vascular-model-repository",
      title: "Vascular Model Repository",
      description: "A public resource for sharing high-quality vascular data and models, with standardized metadata and quality control.",
      section: "Software",
      handler: () => {
          window.open("https://www.vascularmodel.com", "_blank");
      },
    },{
      id: "software-slicerseqseg",
      title: "SlicerSeqSeg",
      description: "3D Slicer extension for seed-based vascular segmentation using SeqSeg and nnU-Net",
      section: "Software",
      handler: () => {
        window.open("https://github.com/numisveinsson/SlicerSeqSeg", "_blank");
      },
    },{
      id: "software-slicerlinflonet",
      title: "SlicerLinFloNet",
      description: "3D Slicer extension for simulation-ready whole-heart meshes and segmentations using LinFlo-Net",
      section: "Software",
      handler: () => {
        window.open("https://github.com/numisveinsson/SlicerLinFloNet", "_blank");
      },
    },{
      id: "software-linflo-net",
      title: "LinFlo-Net",
      description: "Deep learning package for diffeomorphic whole-heart mesh generation",
      section: "Software",
      handler: () => {
        window.open("https://github.com/ArjunNarayanan/LinFlo-Net", "_blank");
      },
    },{
      id: "software-vascular-segment-sampler",
      title: "vascular-segment-sampler",
      description: "Blood vessel image data processing for vascular segmentation and analysis",
      section: "Software",
      handler: () => {
        window.open("https://github.com/numisveinsson/vascular-segment-sampler", "_blank");
      },
    },{id: "post-one-model-heart-and-vessels-how-meshgrow-builds-simulation-ready-cardiovascular-anatomy",
        
          title: "One Model, Heart and Vessels: How MeshGrow Builds Simulation-Ready Cardiovascular Anatomy",
        
        description: "A plain-language explainer of MeshGrow, an automated framework for constructing combined cardiac and vascular models from medical images",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/meshgrow-heart-and-vessels-one-model/";
          
        },
      },{id: "post-how-do-you-turn-a-blurry-ct-scan-into-a-simulation-ready-artery",
        
          title: "How Do You Turn a Blurry CT Scan into a Simulation-Ready Artery?",
        
        description: "A plain-language explainer of SeqSeg, an automated method for building patient-specific vascular models from medical images",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/blurry-ct-to-simulation-ready-artery/";
          
        },
      },{id: "post-surviving-your-first-year-of-graduate-school-lessons-learned",
        
          title: "Surviving Your First Year of Graduate School: Lessons Learned",
        
        description: "Looking back on my PhD, here is the practical advice I wish someone had given me before my first year—on research, coursework, wellbeing, and community.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/surviving-first-year-grad-school/";
          
        },
      },{id: "post-a-guide-to-applying-for-phd-programs-and-choosing-an-advisor-project-and-program",
        
          title: "A Guide to Applying for PhD Programs and Choosing an Advisor, Project, and...",
        
        description: "Practical advice on navigating the PhD application process, from selecting programs to choosing advisors and research projects",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/phd-application-guide/";
          
        },
      },{id: "post-joining-the-predictive-modeling-in-medicine-lab-pmml-at-ut-austin",
        
          title: "Joining the Predictive Modeling in Medicine Lab (PMML) at UT Austin",
        
        description: "I joined Prof. Charley Taylor&#39;s Predictive Modeling in Medicine Lab, part of the Center for Computational Medicine at the Oden Institute and Dell Medical School, UT Austin.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/joining-pmml-taylor-lab/";
          
        },
      },{id: "post-making-a-vascular-model-repository-design-decisions-metadata-and-workflows",
        
          title: "Making a Vascular Model Repository — Design Decisions, Metadata, and Workflows",
        
        description: "Building a reproducible, standardized vascular model repository with traceability, quality control, and support for automated workflows.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2025/vmr/";
          
        },
      },{id: "post-seqseg-now-a-pip-installable-package",
        
          title: "SeqSeg, Now a Pip Installable Package",
        
        description: "A tutorial on setting up SeqSeg for medical image segmentation",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2025/seqseg_pip/";
          
        },
      },{id: "post-seqseg-from-new-dataset-to-training-to-inference",
        
          title: "SeqSeg, From New Dataset to Training to Inference",
        
        description: "A tutorial on setting up SeqSeg for medical image segmentation",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2025/seqseg_setup/";
          
        },
      },{id: "post-paraview-tutorial",
        
          title: "ParaView Tutorial",
        
        description: "A beginner-friendly tutorial on using ParaView for scientific visualization",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2024/paraview/";
          
        },
      },{id: "post-python-101-3-github",
        
          title: "Python 101 (3) Github",
        
        description: "using Github to manage code development",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2024/github/";
          
        },
      },{id: "post-my-most-used-python-packages",
        
          title: "My Most Used Python Packages",
        
        description: "a list of my most used python packages",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2024/py_pckgs/";
          
        },
      },{id: "post-hey-there-welcome-to-my-blog",
        
          title: "Hey there! Welcome to my blog",
        
        description: "Big Picture for the Blog",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2024/welcome/";
          
        },
      },{id: "post-python-101-2-using-git",
        
          title: "Python 101 (2) Using Git",
        
        description: "using git to manage code development",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2024/git/";
          
        },
      },{id: "post-python-101-1-env-setup",
        
          title: "Python 101 (1) Env Setup",
        
        description: "setting up a python conda environment",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2023/conda/";
          
        },
      },{id: "news-passed-qualifying-exam-advanced-to-candidacy-sparkles",
          title: 'Passed Qualifying Exam, Advanced to Candidacy! :sparkles:',
          description: "",
          section: "News",},{id: "news-graduation-msc-mechanical-engineering",
          title: 'Graduation; MSc Mechanical Engineering',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/23_05_20_ms_grad/";
            },},{id: "news-great-news-awarded-the-competitive-landsbankinn-scholarship-2023-to-advance-phd-research",
          title: 'Great News! Awarded the Competitive Landsbankinn Scholarship 2023 to Advance PhD Research.',
          description: "",
          section: "News",},{id: "news-awarded-prestigious-graduate-division-block-grant",
          title: 'Awarded Prestigious Graduate Division Block Grant',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/23_08_14_department_scholarship/";
            },},{id: "news-cvid-2023-conference-selected-for-student-presentation",
          title: 'CVID 2023 Conference. Selected for Student Presentation',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/23_10_22_cvid/";
            },},{id: "news-new-website-is-now-online-boom-numisveinsson-com-boom",
          title: 'New website is now online! :boom: numisveinsson.com :boom:',
          description: "",
          section: "News",},{id: "news-visiting-stanford-university-for-a-day-of-meetings-and-discussions-giving-a-talk-about-my-latest-research-at-prof-alison-marsden-s-lab",
          title: 'Visiting Stanford University for a day of meetings and discussions. Giving a talk...',
          description: "",
          section: "News",},{id: "news-boom-sb3c-conference-2024-boom-my-abstract-seqseg-automatic-image-based-vascular-model-construction-using-sequential-segmentations-has-been-accepted-for-podium-presentation-at-the-2024-summer-biomechanics-bioengineering-and-biotransport-conference-sb3c-to-be-held-in-lake-geneva-wisconsin",
          title: ':boom: SB3C Conference 2024 :boom: : My abstract “SeqSeg: Automatic Image-Based Vascular Model...',
          description: "",
          section: "News",},{id: "news-m-e-department-fellowship",
          title: 'M.E. Department Fellowship',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/24_04_10_me_dep_fellowship/";
            },},{id: "news-sdsc-summer-institute-2024-award",
          title: 'SDSC Summer Institute 2024 Award',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/24_05_31_sdsc_summer/";
            },},{id: "news-cim2-symposium-2024",
          title: 'CIM2 Symposium 2024',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/24_06_04_CIM2_symp/";
            },},{id: "news-finite-element-method-course-ta",
          title: 'Finite Element Method Course TA',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/24_08_22_teaching_fall24/";
            },},{id: "news-paper-published-in-annals-of-biomedical-engineering",
          title: 'Paper Published in Annals of Biomedical Engineering',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/24_09_24_paper_out/";
            },},{id: "news-gave-lecture-in-fem-course",
          title: 'Gave lecture in FEM Course',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/24_11_22_teaching_fall24_lecture/";
            },},{id: "news-end-of-fem-course-ta",
          title: 'End of FEM Course TA',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/24_12_25_teaching_fall24_end/";
            },},{id: "news-star-i-am-excited-to-announce-that-i-have-been-awarded-a-2025-spring-m-e-department-scholarship-by-the-department-of-mechanical-engineering-at-uc-berkeley-this-scholarship-will-support-my-research-on-the-development-of-computational-tools-for-the-analysis-of-blood-flow-and-medical-images-i-am-grateful-to-the-department-for-this-recognition-and-support-star",
          title: ':star: I am excited to announce that I have been awarded a 2025...',
          description: "",
          section: "News",},{id: "news-i-am-thrilled-to-announce-that-i-will-be-graduating-with-my-phd-in-mechanical-engineering-from-uc-berkeley-on-may-24th-2025-i-will-also-be-delivering-the-commencement-speech-at-the-ceremony",
          title: 'I am thrilled to announce that I will be graduating with my PhD...',
          description: "",
          section: "News",},{id: "news-i-had-the-honor-of-delivering-the-commencement-speech-at-the-uc-berkeley-engineering-phd-ceremony-on-may-24-2025-it-was-a-wonderful-experience-to-share-my-journey-and-insights-with-the-graduates-their-families-and-friends-the-full-speech-is-available-on-youtube-watch-the-commencement-speech",
          title: 'I had the honor of delivering the commencement speech at the UC Berkeley...',
          description: "",
          section: "News",},{id: "news-attended-fimh-2025-in-dallas-texas-presented-our-latest-research-on-combined-cardiac-and-vascular-modeling-and-simulation-for-improved-patient-outcomes",
          title: 'Attended FIMH 2025 in Dallas, Texas. Presented our latest research on combined cardiac...',
          description: "",
          section: "News",},{id: "news-attended-asme-sb3c-summer-bioengineering-conference-2025-in-santa-ana-pueblo-new-mexico-presented-our-latest-research-on-automatic-vascular-model-construction-and-simulation",
          title: 'Attended ASME SB3C Summer Bioengineering Conference 2025 in Santa Ana Pueblo, New Mexico....',
          description: "",
          section: "News",},{id: "news-phd-thesis-submitted-officially-dr-sveinsson-cepero",
          title: 'PhD Thesis Submitted! Officially Dr. Sveinsson Cepero 🎉',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/25_08_15_thesis_submitted/";
            },},{id: "news-attended-cmbbe-conference-in-barcelona-spain-helped-organize-a-simvascular-workshop-where-i-presented-on-recent-developments-in-simvascular-and-future-directions",
          title: 'Attended CMBBE conference in Barcelona, Spain. Helped organize a SimVascular workshop where I...',
          description: "",
          section: "News",},{id: "news-i-had-the-incredible-opportunity-to-attend-the-miccai-2025-conference-held-in-daejeon-south-korea-from-september-23-27-2025-the-field-of-medical-imaging-and-ai-is-rapidly-evolving-and-it-was-inspiring-to-see-the-latest-research-and-innovations-presented-by-experts-from-around-the-world",
          title: 'I had the incredible opportunity to attend the MICCAI 2025 conference held in...',
          description: "",
          section: "News",},{id: "news-joined-the-predictive-modeling-in-medicine-lab-pmml-at-ut-austin",
          title: 'Joined the Predictive Modeling in Medicine Lab (PMML) at UT Austin',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/25_10_25_pmml/";
            },},{id: "news-abstract-sub-voxel-vascular-segmentation-from-coarse-resolution-medical-imaging-has-been-accepted-for-oral-presentation-at-the-10th-world-congress-of-biomechanics-wcb-2026-in-vancouver-canada-july-11-15-2026-session-oa144-image-based-cardiovascular-biomechanics-july-14-2026",
          title: 'Abstract “Sub-Voxel Vascular Segmentation from Coarse Resolution Medical Imaging” has been accepted for...',
          description: "",
          section: "News",},{id: "news-abstract-scalable-automation-of-cardiovascular-geometric-modeling-for-patient-specific-simulation-has-been-accepted-for-oral-presentation-at-wccm-eccomas-2026-in-munich-germany-july-19-24-2026-mini-symposium-ms120-recent-advances-in-computational-methods-for-the-cardiovascular-system",
          title: 'Abstract “Scalable Automation of Cardiovascular Geometric Modeling for Patient-Specific Simulation” has been accepted...',
          description: "",
          section: "News",},{id: "news-new-paper-published-meshgrow-in-jrsm-cardiovascular-disease",
          title: 'New Paper Published: MeshGrow in JRSM Cardiovascular Disease',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/26_07_11_meshgrow_journal/";
            },},{id: "news-oral-presentation-at-wcb-2026-in-vancouver",
          title: 'Oral presentation at WCB 2026 in Vancouver',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/26_07_14_wcb_vancouver/";
            },},{id: "news-gave-a-keynote-talk-on-scalable-automation-of-cardiovascular-geometric-modeling-for-patient-specific-simulation-at-wccm-eccomas-2026-in-munich-germany-presented-in-mini-symposium-ms120-recent-advances-in-computational-methods-for-the-cardiovascular-system-the-talk-covered-meshgrow-linflo-net-and-seqseg-citing-meshgrow-jrsm-cardiovascular-disease-2026-the-earlier-meshgrow-conference-paper-fimh-2025-linflo-net-journal-of-biomechanical-engineering-2024-and-seqseg-annals-of-biomedical-engineering-2025",
          title: 'Gave a keynote talk on “Scalable Automation of Cardiovascular Geometric Modeling for Patient-Specific...',
          description: "",
          section: "News",},{id: "news-new-paper-published-miros-in-cardiovascular-engineering-and-technology",
          title: 'New Paper Published: MIROS in Cardiovascular Engineering and Technology',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/26_12_03_miros_journal/";
            },},{id: "projects-automatic-vessel-tracking",
          title: 'Automatic Vessel Tracking',
          description: "using machine learning to algorithmically track blood vessels without manual input",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_autotrack/";
            },},{id: "projects-bioprinting-modeling-cell-survival",
          title: 'Bioprinting; Modeling Cell Survival',
          description: "Modeling chemical concentration via diffusion equation to inform bioprinting template design",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_bioconcentration/";
            },},{id: "projects-continuous-blood-pressure-analysis",
          title: 'Continuous blood pressure analysis',
          description: "understanding blood pressure waveforms from wearable devices",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_bpmon/";
            },},{id: "projects-meshgrow-combining-vascular-and-cardiac-models-into-one",
          title: 'MeshGrow - Combining Vascular and Cardiac Models into One',
          description: "combining the models of the heart and the blood vessels into a single simulation-ready model for patient-specific simulations",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_cardiac_combo/";
            },},{id: "projects-computational-parallelism-to-boost-blood-vessel-tracking",
          title: 'Computational Parallelism to Boost Blood Vessel Tracking',
          description: "Final Project for CS267 - Applications of Parallel Computers",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_cs267_parallel/";
            },},{id: "projects-learning-blood-vessel-centerline-from-medical-images",
          title: 'Learning Blood Vessel Centerline from Medical Images',
          description: "Final Project for CS280 - Computer Vision",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_cs280map_centerline/";
            },},{id: "projects-leveraging-transformers-for-blood-vessel-tracing",
          title: 'Leveraging Transformers for Blood Vessel Tracing',
          description: "Final Project for CS282A - Designing and Understanding Deep Neural Networks",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_cs282A_trans/";
            },},{id: "projects-deep-learning-to-locate-heart-in-medical-image-volume",
          title: 'Deep Learning to Locate Heart in Medical Image Volume',
          description: "Utilizing deep object detection techniques for heart location prediction in medical image volume",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_heart_loc/";
            },},{id: "projects-object-detection-for-blood-vessels",
          title: 'Object Detection for Blood Vessels',
          description: "Utilizing deep object detection techniques for blood vessel detection in medical image data",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_local_outlet_det/";
            },},{id: "projects-modeling-effect-of-bad-working-posture-on-vertebral-health",
          title: 'Modeling Effect of Bad Working Posture on Vertebral Health',
          description: "Final Project for ME210 - Orthopaedic Biomechanics",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_me210_ortho/";
            },},{id: "projects-effect-of-modeling-variability-on-aneurysm-analysis",
          title: 'Effect of Modeling Variability on Aneurysm Analysis',
          description: "Final Project for MEC213 - Biofluid Mechanics",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_me213model_wss/";
            },},{id: "projects-reduced-order-blood-flow-modeling",
          title: 'reduced-order blood flow modeling',
          description: "improving ROM parameters and automatizing medical image -&gt; model pipeline",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_rom/";
            },},{id: "projects-simvascular",
          title: 'SimVascular',
          description: "an open-source software for patient-specific blood flow simulations",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_simvasc/";
            },},{id: "projects-transformers-for-tracking",
          title: 'Transformers for Tracking',
          description: "Utilizing transformer neural network architecture to exploit the sequential nature of blood vessel tracking",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_trans_tracing/";
            },},{id: "projects-seqseg-patient-specific-vascular-geometric-modeling",
          title: 'SeqSeg - Patient-Specific Vascular Geometric Modeling',
          description: "a machine learning approach to segment CT and MR images",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_vascseg/";
            },},{id: "projects-hemodynamic-simulations-of-aneurysms-modeled-using-machine-learning",
          title: 'hemodynamic simulations of aneurysms modeled using machine learning',
          description: "validating the use of machine learning for segmenting abdominal aortic aneurysms from CT and MR images for hemodynamic simulations",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_vascsegsim/";
            },},{id: "projects-vmr",
          title: 'VMR',
          description: "an open-access dataset of vascular models with simulation results",
          section: "Projects",handler: () => {
              window.location.href = "/projects/proj_vmr/";
            },},{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%6E%75%6D%69@%75%74%65%78%61%73.%65%64%75", "_blank");
        },
      },{
        id: 'social-github',
        title: 'GitHub',
        section: 'Socials',
        handler: () => {
          window.open("https://github.com/numisveinsson", "_blank");
        },
      },{
        id: 'social-linkedin',
        title: 'LinkedIn',
        section: 'Socials',
        handler: () => {
          window.open("https://www.linkedin.com/in/numi-sveinsson-cepero-3a0069173", "_blank");
        },
      },{
        id: 'social-orcid',
        title: 'ORCID',
        section: 'Socials',
        handler: () => {
          window.open("https://orcid.org/0009-0000-6389-6631", "_blank");
        },
      },{
        id: 'social-rss',
        title: 'RSS Feed',
        section: 'Socials',
        handler: () => {
          window.open("/feed.xml", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=wm_dyVcAAAAJ", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
