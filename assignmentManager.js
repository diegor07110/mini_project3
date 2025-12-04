// Assignment Class
class Assignment {
    // Private grade
    #grade;

    // Constructor setting assignmentName and status
    constructor(assignmentName, status) {
        this.assignmentName = assignmentName;
        this.status = status;
    }

    // Grade setter
    setGrade(grade) {
        this.#grade = grade;

        if (grade>50) {
            this.status = "pass";
        } else {
            this.status = "fail";
        }
    }

    // Grade getter. Helps with calculating overall grade
    getGrade() {
        return this.#grade;
    }
}

// Student Class
class Student {
    // Constructor. fullName, email, observer are passed. Also creates array of assignmentStatuses and overallGrade number
    constructor(fullName, email, observer) {
        this.fullName = fullName;
        this.email = email;
        this.overallGrade = 0;
        this.observer = observer;
        this.assignmentStatuses = [];
    }

    // fullName setter
    setFullName(fullName) {
        this.fullName = fullName;
    }

    // email setter
    setEmail(email) {
        this.email = email;
    }

    // updateAssignmentStatus method. Recalculates grade, and makes observer send notification
    updateAssignmentStatus(name, grade) {
        const assignment = this.assignmentStatuses.find(a => a.assignmentName === name) || null;
        
        // Releasing new assignment if it doesn't already exist
        if (!assignment) {
            this.assignmentStatuses.push(new Assignment(name, "released"));

            // Release notification
            if (this.observer) {
                this.observer.notify(this.fullName, name, "released");
            }
        } else if (grade !== null && grade !== undefined) { // Setting grade and recalculating overall grade if grade was passed
            assignment.setGrade(grade);

            // Release notification
            if (this.observer) {
                this.observer.notify(this.fullName, name, assignment.status);
            }

            // Recalculate overall grade
            this.getGrade();
        }
    }

    // Returns assignment status 
    getAssignmentStatus(name) {
        const assignment = this.assignmentStatuses.find(a => a.assignmentName === name) || null;

        if (!assignment) {
            return "Hasn't been assigned";
        } 

        if (assignment.status === "pass") return "Pass";
        if (assignment.status === "fail") return "Fail";
        return assignment.status;
    }

    // To calculate overall grade and return it
    getGrade() {
        // Total and counter
        let total = 0;
        let count = 0;
        
        // Looping through assignments
        this.assignmentStatuses.forEach(assignment => {
            const grade = assignment.getGrade();
            // incrementing count and adding individual grade to total if grade exists
            if (grade !== null && grade !== undefined) {
                total += assignment.getGrade();
                count++;
            }
        });

        // avoiding div by 0
        if (count === 0) {
            this.overallGrade = 0;
        } else {
            this.overallGrade = total / count; // calculating average grade 
        }

        // Returning average grade
        return this.overallGrade;
    }

    // To submit assignment
    submitAssignment(name) {
        let assignment = this.assignmentStatuses.find(a => a.assignmentName === name) || null;

        // Adding new assignment if it doesn't exist
        if (!assignment) {
            assignment = new Assignment(name, "released");
            this.assignmentStatuses.push(assignment);
        } 

        // Doing nothing if assignment was already submitted/graded
        if (assignment.status === "submitted" || assignment.status === "pass" || assignment.status === "fail") {
            return;
        }

        // Updating status
        assignment.status = "submitted";

        // Observer notification
        if (this.observer) {
            this.observer.notify(this.fullName, name, "submitted");
        }

        // Timeout function for grading
        setTimeout(() => {
        // Calculating random grade 0-100
        const grade = Math.floor(Math.random()*101);

        // Setting grade
        assignment.setGrade(grade);

        // Notification from observer
        if (this.observer) {
            this.observer.notify(this.fullName, name, assignment.status);
        }

        // Recalculating average grade
        this.getGrade();
        }, 500);
    }

    // Method for student to start working on assignment
    startWorking(name) {
        let assignment = this.assignmentStatuses.find(a => a.assignmentName === name) || null;

        // Adding assignment if it does not already exist
        if (!assignment) {
            assignment = new Assignment(name, "released");
            this.assignmentStatuses.push(assignment);
        }

        // Updating status 
        assignment.status = "working";

        // Observer notification
        if (this.observer) {
            this.observer.notify(this.fullName, name, "working");
        }

        // Timeout for submission. Reminders forcing submission is handled in the reminder method of ClassList
        setTimeout(() => {
            this.submitAssignment(name);
        }, 500);
    }
}

// Class for ClassList
class ClassList {
    // Constructor with observer and which creates student list array
    constructor(observer) {
        this.studentList = [];
        this.observer = observer;
    }

    // Method to add a student to list. Prints a notification
    addStudent(student) {
        this.studentList.push(student);
        console.log(`${student.fullName} has been added to the classlist.`);
    }

    // Method to remove a student from the list. Uses filter
    removeStudent(name) {
        this.studentList = this.studentList.filter(student => student.fullName !== name);
    }

    // Method to find a student by their full name. Uses find
    findStudentByName(fullName) {
        return this.studentList.find(student => student.fullName === fullName) || null;
    }

    // Method to find the names of students with outstanding assignments
    findOutstandingAssignments(assignmentName) {
        const outstandingStudents = [];

        // If assignment name was passed, looping through student list and adding students to return array if they have assignments which have not been submitted/graded
        if (assignmentName) {
            this.studentList.forEach(student => {
                const status = student.getAssignmentStatus(assignmentName);

                if (status !== "Hasn't been assigned" && status !== "submitted" && status !== "Pass" && status !== "Fail") {
                    outstandingStudents.push(student.fullName);
                }
            });
        } else { // Otherwise, looping through student list to find students with any outstanding assignments
            this.studentList.forEach(student => {

                // Making boolean for student that is true if they have any outstanding assignment
                const outstanding = student.assignmentStatuses.some(assignment => {
                    const status = assignment.status;
                    return (status !== "submitted" && status !== "pass" && status !== "fail");
                });

                // If student has any outstanding assignment, adding them to return array
                if (outstanding) {
                    outstandingStudents.push(student.fullName);
                }       
            });
        }

        // Returning list of outstanding students
        return outstandingStudents;
    }

    // Method to release assignments in parallel with Promise.all
    releaseAssignmentsParallel(assignmentNames) {
        // Array of promises
        const promises = [];

        // Looping through students
        this.studentList.forEach(student => {
            // Looping through each student's assignments
            assignmentNames.forEach(name => {
                // Creating promises to update assignment status
                promises.push(new Promise(resolve => {
                    student.updateAssignmentStatus(name);
                    resolve();
                }));
            });
        });

        // Return
        return Promise.all(promises); 
    }

    // Method to send reminder for a particular assignment
    sendReminder(assignmentName) {
        // Looping through student list
        this.studentList.forEach(student => {
            let assignment = student.assignmentStatuses.find(a => a.assignmentName === assignmentName) || null;

            // Adding assignment if it does not exist
            if (!assignment) {
                assignment = new Assignment(assignmentName, "released");
                student.assignmentStatuses.push(assignment);

                if (this.observer) {
                    this.observer.notify(student.fullName, assignmentName, "released");
                }
            }

            const status = assignment.status;

            // Doing nothing if assignment was submitted/graded
            if (status === "submitted" || status === "pass" || status === "fail") {
                return;
            }

            // Updating assignment status for reminder
            assignment.status = "final reminder";

            // Observer notification
            if (this.observer) {
                this.observer.notify(student.fullName, assignmentName, "final reminder");
            }

            // Forcing submission
            student.submitAssignment(assignmentName);
        });
    }
}

// Observer class
class Observer {
    // Notification method
    notify(studentName, assignmentName, status) {
        // Switch case with formatted outputs for each status
        switch (status) {
            case "released":
                console.log(`Observer -> ${studentName}, ${assignmentName} has been released.`);
                break;
            case "working":
                console.log(`Observer -> ${studentName} is working on ${assignmentName}.`);
                break;
            case "submitted":
                console.log(`Observer -> ${studentName} has submitted ${assignmentName}.`);
                break;
            case "pass":
                console.log(`Observer -> ${studentName} has passed ${assignmentName}.`);
                break;
            case "fail":
                console.log(`Observer -> ${studentName} has failed ${assignmentName}.`);
                break;
            case "final reminder":
                console.log(`Observer -> ${studentName}, ${assignmentName} final reminder.`);
                break;
            default:
                console.log(`Observer -> ${studentName}, ${assignmentName} status is ${status}.`);    
        }
    }
}
