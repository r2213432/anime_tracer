# Personal Project – First Submission
### This is the first of the two planned submissions for the individual project:

* First submission → Tuesday, 27 October 2026

    * Project specification and design.

* Final submission → Wednesday, 15 December 2026

    * Final working prototype: a web application based on a microservices architecture, providing an HTML5 user interface and programmatic APIs, and connected to one or more data stores. The application may additionally consume data from external Web APIs or open-data sources. The application may integrate third party LLMs to provide some degree of intelligence to the web solution development, e.g. in the form of an assistant or chatbot. 

# First Submission
Prepare a PowerPoint presentation describing and designing your proposed project.

The presentation should include the following sections:

## 1. Project title and description
Provide:

* A clear **project title**.

* A short paragraph explaining the problem the application addresses, its intended users and its main purpose.

## 2. Main objectives and functionality
Describe the main objectives of the project and the key functionality that the final application should provide.

Clearly distinguish between:

* **Core functionality** required for the working prototype.

* **Optional or advanced functionality** that may be implemented if time permits.

## 3. Solution architecture
Describe the proposed architecture of the application and include an architecture diagram.

The solution must follow a microservices-oriented architecture and include at least:

* One backend service implemented in **Python**, preferably using **FastAPI** or **GraphQL**.

* One backend service implemented in **Node.js**.

* **RESTful** APIs for communication between the different components.

* A Gateway that orchestrates the services behind
* A web client implemented using modern **HTML5, JavaScript and/or TypeScript**.

* One or more data-storage components.

The architecture should clearly identify:

* Web client.

* Backend services.

* APIs.

* Databases/data stores.

* External services or data sources or LLMs, if applicable.

* Communication between the different components.

You should also indicate which component acts as the main entry point, API Gateway or controller for the application.

## 4. Technologies to be used
Describe the main technologies that you plan to use and explain briefly what role each one plays.

The project should ideally combine:

* **Python + FastAPI** for at least one RESTful service or GrapQL service.

* **Node.js** for at least one additional service.

Modern **JavaScript / TypeScript**, using ES modules and current language practices.

* **HTML5** for the user-facing web interface.

* **OpenAPI 3.x** documentation for the REST APIs.

* At least one database or persistent data store.

Depending on the project requirements, suitable data technologies may include:

* A **relational database** such as PostgreSQL.

* A **NoSQL/document database** such as MongoDB.

* A **vector database** such as Qdrant to perform semantic search. 
* A **search/data-analysis platform** such as Elasticsearch.

* Use of a **third party LLM API**, e.g. OpenAI, Claude, Gemini and so on. 
The choice of technologies should be justified by the requirements of your particular application rather than by trying to use every technology covered in the subject.

Where appropriate, the project may additionally use:

* **GraphQL** as an additional programmatic interface.

* External REST or Web APIs from where data can be extracted, e.g. DBpedia or Wikidata. 

* Authentication and protected endpoints using mechanisms such as **OAuth2 and JWT**.

* JavaScript fetch() and asynchronous programming with **Promises / async-await** for client–server communication.

## 5. Data model and external data
Describe the main information managed by your application.

Include an initial **data model** showing:

* Main entities/resources.

* Relevant attributes.

* Relationships between entities.

* Which database or data store will contain each type of information.

One of the objectives of the module is to work with information available on the **Web and Web of Data** or **generated**, driven by your system's logic, **by LLMs**.

Therefore, as additional functionality, you are encouraged to enrich your application with information obtained from an **external data source** or **generator**, for example:

* An open-data portal.

* A statistical institute.

* A public REST API.

* Another structured Web data source.

* An LLM
If you plan to use an external source, identify it and briefly explain:

1. What data it provides.

2. How your application will retrieve it.

3. How that information will be integrated with your own data.

## 6. User interface sketch
Include an initial sketch, wireframe or mock-up of the main screens of the application.

Indicate whether you plan to implement the web interface as:

* SPA – Single Page Application, or

* MPA – Multi-Page Application.

Briefly justify your choice.

The sketches do not need to represent the final visual design. Their purpose is to demonstrate the expected **navigation, interaction and main functionality** of the application.

## 7. Real world deployment
How would you deploy the app, maintain it and even launch to the market? What business model could be suitable?

# Expected result of this submission
After this first submission, another developer should be able to understand:

**What you are going to build → what functionality it will provide → how it will be architected → which technologies and APIs it will use → how its data will be organised → and what the initial user interface will look like.**

At this stage, a complete implementation is not required. The objective is to demonstrate that the project is sufficiently well specified and technically designed before proceeding with the final implementation.